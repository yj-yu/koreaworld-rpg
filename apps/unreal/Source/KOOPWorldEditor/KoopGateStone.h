#pragma once
#include "KoopGateCourses.h"
#include <cstring>
#include <map>
#include <utility>

// gen_gwanghwamun_gate.portal has a raised face, a soffit return and
// an outer return for each arch stone. Match them by the shared edges.
// Recover coursed masonry separately. Preserve doors and painted ceilings.
namespace KoopGate
{
class Arch : public Courses
{
    enum class Patch { None, Palace, Light, Dark, Return };
    static Patch Kind(const Point& P)
    {
        if (!Near(1024.*P.UV[0],1024.*P.Tags[0]) || !Near(1024.*P.UV[1],1024.*P.Tags[1]))
            return Patch::None;
        const double U=1024.*P.UV[0],V=1024.*P.UV[1];
        if ((Near(U,771.) || Near(U,893.)) && (Near(V,3.) || Near(V,125.))) return Patch::Palace;
        if (!Near(V,694.)) return Patch::None;
        if (Near(U,208.)) return Patch::Light;
        if (Near(U,144.)) return Patch::Dark;
        return Near(U,240.) ? Patch::Return : Patch::None;
    }
    static bool Swatches(const KoopTexture::View& Day)
    {
        if (!Day.Pixels || Day.Mode || Day.WrapS || Day.WrapT || Day.Width!=1024 || Day.Height!=1024)
            return false;
        auto Texel=[&](int U,int V){return Day.Pixels+4*(V*1024+U);};
        for (int U:{144,208,240}) for (int I=-6;I<=6;++I) for (int J=-6;J<=6;++J)
            if (std::memcmp(Texel(U+I,694+J),Texel(U,694),4)) return false;
        return Texel(208,694)[1]>Texel(144,694)[1]+15 && Texel(144,694)[1]>Texel(240,694)[1]+12;
    }

    struct Return
    {
        Id FaceAt=0;
        Vec Start{},A{},B{};
    };
    using Edge=std::pair<Vec,Vec>;
    using Reveal=std::map<Edge,Return>;
    struct Stone
    {
        // Index 0 and 1 run along the inner chord, 2 and 3 the outer.
        Point Face[4]{};
        Vec Back[4]{};
        Vec Out{},Side{},Radial{};
        double Inside=0,Outside=0,Height=0,Projection=0,Seed=0;
        bool Palace=false;

        bool Measure()
        {
            for (int I=0;I<4;++I)
            {
                if (Dot(Normal(Face[I]),Normal(Face[0]))<.99) return false;
                const double Depth=Dot(Delta(Position(Face[I]),Back[I]),Normal(Face[0]));
                if (Depth<7. || Depth>33. || (I && std::abs(Depth-Projection)>.91)) return false;
                if (!I) Projection=Depth;
            }
            auto Vector=[&](int A,int B){return Delta(Position(Face[A]),Position(Face[B]));};
            const Vec Low=Vector(1,0),High=Vector(3,2),A=Vector(2,0),B=Vector(3,1);
            Inside=Length(Low);
            Outside=Length(High);
            Height=.5*(Length(A)+Length(B));
            if (Inside<31. || Inside>44. || Outside<Inside+5. || Outside>Inside+14. ||
                Height<53. || Height>64. || std::abs(Length(A)-Length(B))>2.) return false;
            Side=Unit(Add(Low,High));
            Radial=Unit(Add(A,B));
            Out=Normal(Face[0]);
            if (Dot(Unit(Low),Unit(High))<.99 || std::abs(Dot(Side,Radial))>.11 ||
                std::abs(Out[2])>.01 || std::abs(Dot(Out,Side))>.02 || std::abs(Dot(Out,Radial))>.02)
                return false;
            Seed=Dot(Position(Face[0]),{.131,.071,.189});
            return true;
        }

        Vec Interpolate(double U,double V,bool Rear) const
        {
            auto At=[&](int I){return Rear ? Back[I] : Position(Face[I]);};
            return Mix(Mix(At(0),At(1),U),Mix(At(2),At(3),U),V);
        }

        Vec Dress(double U,double V,bool Compact) const
        {
            // Estimate the rise of the arch from its two chord lengths.
            // Bend away from the opening. Hold every source corner.
            const double Span=Blend(Inside,Outside,V);
            const double Rise=U*(1.-U)*Span*(Outside-Inside)/(2.*Height);
            const Vec Base=Add(Interpolate(U,V,false),Radial,Rise);
            const double X=U*Span,Y=V*Height;
            const double Distance=std::min({X,Span-X,Y,Height-Y});
            const double Rim=Ease(0.,2.2,Distance);
            const double Cut=Ease(1.7,2.6,Distance)-Ease(2.6,3.9,Distance);
            const double Wear=std::sin(Seed+.28*X-.109*Y)*std::sin(.217*Y+.038*X-Seed);
            double Lift=Rim*(.86+.136*Wear+.068*std::sin(Seed))-.152*Cut;
            if (!Compact)
            {
                const double Scar=std::sin(Seed+2.*U+1.481*Y+.16*X);
                Lift+=Rim*(.048*Scar+.027*std::sin(.94*X-.67*Y+Scar));
            }
            return Add(Base,Out,Lift);
        }
    };

    static bool Find(const KoopGeometry::View& Source,std::vector<Stone>& Stones,
                     std::vector<unsigned char>& Taken)
    {
        if (Source.Vertices<600 || Source.Vertices>50000 || Source.Indices>150000) return false;
        std::vector<Quad> Faces;
        Reveal Ledger;
        for (Id I=0;I<Source.Vertices;++I)
        {
            const Point P=Source.At(I);
            for (double C:P.P) if (std::abs(C)>20000.) return false;
            if (!Near(P.Colour[0]*100.,96.) || !Near(P.Colour[1]*100.,91.) ||
                !Near(P.Colour[2]*100.,84.) || P.Colour[3]!=1.f) return false;
        }
        for (Id I=0;I<Source.Indices;I+=3)
        {
            Quad Q;
            const auto K=Kind(Source.At(Source.Index(I)));
            if (K==Patch::None || !Q.Read(Source,I)) continue;
            if (!std::all_of(Q.P,Q.P+4,[&](const Point& P){return Kind(P)==K;})) continue;
            if (K==Patch::Return)
            {
                for (int J=0;J<4;++J)
                {
                    const Vec A=Position(Q.P[J]),B=Position(Q.P[(J+1)%4]);
                    const Return Side{I,A,Position(Q.P[(J+3)%4]),Position(Q.P[(J+2)%4])};
                    auto Added=Ledger.emplace(std::minmax(A,B),Side);
                    if (!Added.second) Added.first->second.FaceAt=Source.Indices;
                }
            }
            else if (std::abs(Q.P[0].N[2])<.01) Faces.push_back(Q);
            I+=3;
        }
        Taken.assign(Source.Indices/3,0);
        auto Consume=[&](Id I)
        {
            if (I+6>Source.Indices || Taken[I/3] || Taken[I/3+1]) return false;
            Taken[I/3]=Taken[I/3+1]=1;
            return true;
        };
        int Crests=0;
        for (const auto& Q:Faces)
        {
            int Inner=-1,Count=0;
            double Short=1000.;
            const Return* Match[4]{};
            for (int J=0;J<4;++J)
            {
                const Vec A=Position(Q.P[J]),B=Position(Q.P[(J+1)%4]);
                const auto It=Ledger.find(std::minmax(A,B));
                if (It==Ledger.end()) continue;
                Match[J]=&It->second;
                const double Span=Length(Delta(A,B));
                if (Span<Short) {Inner=J; Short=Span;}
                ++Count;
            }
            // Other white quads include the upper courses and coping.
            if (!Count) continue;
            if (Count!=2 || Inner<0 || !Match[(Inner+2)%4] || Stones.size()>=110) return false;
            if (!Consume(Q.FaceAt)) return false;
            Stone Block;
            Block.Palace=Kind(Q.P[0])==Patch::Palace;
            if (!Stones.empty() && Block.Palace!=Stones[0].Palace) return false;
            if (Block.Palace)
            {
                unsigned Mask=0;
                for (const auto& P:Q.P)
                    Mask|=1u<<((P.UV[0]*1024.>832. ? 1 : 0)+(P.UV[1]*1024.>64. ? 2 : 0));
                if (Mask!=15) return false;
            }
            for (int J:{0,2})
            {
                const int EdgeAt=(Inner+J)%4;
                const auto& Side=*Match[EdgeAt];
                if (!Consume(Side.FaceAt)) return false;
                const int A=J==0 ? 0 : 3,B=J==0 ? 1 : 2;
                Block.Face[A]=Q.P[EdgeAt];
                Block.Face[B]=Q.P[(EdgeAt+1)%4];
                const bool Same=Position(Block.Face[A])==Side.Start;
                Block.Back[A]=Same ? Side.A : Side.B;
                Block.Back[B]=Same ? Side.B : Side.A;
            }
            if (!Block.Measure()) return false;
            if (Block.Projection>16.) ++Crests;
            Stones.push_back(Block);
        }
        return !Stones.empty() && (Stones[0].Palace ? (Stones.size()==110 && Crests==6) :
            (Stones.size()==42 && Crests==2));
    }

    static double Fraction(int I,int N)
    {
        const double T=double(I)/N;
        // More samples at the worn shoulder than in the flat centre.
        return .16*T+.84*T*T*(3.-2.*T);
    }
    bool Carve(const Stone& Block,bool Compact)
    {
        const int W=Compact ? 9 : 28,H=Compact ? 11 : 34;
        const int Rows=Compact ? 2 : 6;
        // UV2 follows the tangent axes of the day painting in centimetres.
        // Translate the cut per block. Never slide the grain between levels.
        const double X=80.+64.*std::sin(Block.Seed);
        const double Y=80.+64.*std::sin(Block.Seed*1.79);
        const double Width=.5*(Block.Inside+Block.Outside);
        const bool Turn=Block.Palace && std::abs(Block.Face[1].UV[0]-Block.Face[0].UV[0])<.01;
        std::vector<Point> Points;
        Points.reserve((W+1)*(H+1));
        for (int J=0;J<=H;++J) for (int I=0;I<=W;++I)
        {
            const double U=Fraction(I,W),V=Fraction(J,H);
            const auto& P=Block.Face;
            auto Chart=[&](int Axis)
            {
                if (!Block.Palace)
                    return P[0].UV[Axis]+(8.*(Axis==0 ? U : V)-4.)/1024.;
                return Blend(Blend(P[0].UV[Axis],P[1].UV[Axis],U),
                    Blend(P[2].UV[Axis],P[3].UV[Axis],U),V);
            };
            // Preserve both maps at the palace. The city faces only
            // spread the sample inside a verified constant swatch.
            const double S=Chart(0),T=Chart(1);
            Points.push_back(AtPoint(P[0],Block.Dress(U,V,Compact),S,T,S,T));
            const double A=Block.Palace ? (S*1024.-771.)/122. : U;
            const double B=Block.Palace ? (T*1024.-3.)/122. : V;
            Grain.push_back({float(X+A*(Turn ? Block.Height : Width)),float(Y+B*(Turn ? Width : Block.Height))});
        }
        const bool Forward=Dot(Cross(Block.Side,Block.Radial),Block.Out)>0.;
        if (!Grid(W+1,H+1,Points,Forward)) return false;

        // End joints taper back to the original chord. The two open
        // radial cuts meet the neighbouring stone on the back plane.
        for (int FaceAt=0;FaceAt<4;++FaceAt)
        {
            const bool Axial=FaceAt>=2,Last=FaceAt%2!=0;
            const int Count=Axial ? H : W;
            const Vec Right=Axial ? Block.Radial : Block.Side;
            const Vec Away=Add({},Axial ? Block.Side : Block.Radial,Last ? 1. : -1.);
            const bool Order=Dot(Cross(Block.Out,Right),Away)>0.;
            Points.clear();
            for (int J=0;J<=Rows;++J) for (int I=0;I<=Count;++I)
            {
                const double Along=Fraction(I,Count),Depth=double(J)/Rows;
                const double U=Axial ? double(Last) : Along,V=Axial ? Along : double(Last);
                const Vec P=Mix(Block.Dress(U,V,Compact),Block.Interpolate(U,V,true),Depth);
                const double S=(236.+8.*Along)/1024.,T=(690.+8.*Depth)/1024.;
                Points.push_back(AtPoint(Block.Face[0],P,S,T,S,T));
                const double Span=Axial ? Block.Height : Last ? Block.Outside : Block.Inside;
                Grain.push_back({float(X+Along*Span),float(Y+Depth*Block.Projection)});
            }
            if (!Grid(Count+1,Rows+1,Points,Order)) return false;
        }
        return true;
    }

public:
    Id Retained=0,ArchStart=0;
    bool Form(const KoopGeometry::View& Source,const KoopTexture::View& Day,bool Compact=false)
    {
        *this=Arch{};
        std::vector<Stone> Blocks;
        std::vector<unsigned char> Taken;
        if (!Swatches(Day) || !Find(Source,Blocks,Taken)) return false;
        // Only the palace uses the light stone painting in the top row.
        const int Centre=Day.Pixels[4*(14*1024+780)+1],Rim=Day.Pixels[4*(3*1024+780)+1];
        if (Blocks[0].Palace!=(Centre>=210 && Centre>Rim+40)) return false;
        Layout Wall;
        if (!Survey(Source,Day,Blocks[0].Palace,Taken,Wall)) return false;
        Retain(Source,Taken);
        Retained=Indices;
        Grain.resize(Vertices);
        if (!DressWall(Wall,Compact))
        {
            *this=Arch{};
            return false;
        }
        ArchStart=Indices;
        for (const auto& Block:Blocks)
        {
            if (Carve(Block,Compact) && Grain.size()==Vertices) continue;
            *this=Arch{};
            return false;
        }
        return true;
    }
};
}
