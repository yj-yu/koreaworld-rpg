#pragma once
#include "KoopDressedStone.h"
#include <map>
#include <utility>

// Work on the exported GraniteColor quads from gen_cheomseongdae.py.
// No second tower profile, rotation, opening or stone layout.
namespace KoopGate
{
class Observatory : public DressedStone
{
    using Edge=std::pair<Vec,Vec>;
    using Joints=std::multimap<Edge,std::pair<Id,int>>;
    struct Block
    {
        // Walk the four corners from the lower edge, in source winding.
        Point P[4]{},Shoulder[4]{};
        Vec Rim[4]{};
        Vec NormalOut{};
        double Width=0.,Height=0.,Seed=0.;
        int Course=0;

        bool Measure(const Quad& Q)
        {
            int Start=0;
            double Bottom=1000.;
            for (int I=0;I<4;++I)
            {
                const double Z=.5*(Q.P[I].P[2]+Q.P[(I+1)%4].P[2]);
                if (Z<Bottom) {Bottom=Z; Start=I;}
            }
            for (int I=0;I<4;++I) P[I]=Q.P[(Start+I)%4];
            auto Side=[&](int I){return Delta(Position(P[(I+1)%4]),Position(P[I]));};
            Height=.5*(Length(Side(1))+Length(Side(3)));
            Width=.5*(Length(Side(0))+Length(Side(2)));
            if (Width<50. || Width>121. || Height<25. || Height>30. ||
                std::abs(Side(0)[2])>.65 || std::abs(Side(2)[2])>.65) return false;
            const double Level=(Bottom-47.-1.6)*27./805.;
            Course=int(std::lround(Level));
            if (Course<0 || Course>26 || std::abs(Level-Course)>.025) return false;
            const auto Centre=Add({},Add(Position(P[0]),Position(P[1])),.5);
            NormalOut=Normal(P[0]);
            const double Radius=std::hypot(Centre[0],Centre[1]);
            if (Radius<132. || Radius>250. ||
                Dot(NormalOut,{Centre[0],Centre[1],0.})<.92*Radius) return false;
            Seed=Dot(Centre,{.048,.113,.176});
            return true;
        }

        // A face shares all four edges with individually tinted returns.
        // The long crossing stones have the same colour on every side.
        bool Match(const Quad& Front,const Joints& Ledger,const std::vector<Quad>& Quads,
                   std::vector<unsigned char>& Taken)
        {
            int Shadows=0;
            auto Take=[&](Id At)
            {
                if (Taken[At/3] || Taken[At/3+1]) return false;
                Taken[At/3]=Taken[At/3+1]=1;
                return true;
            };
            if (!Take(Front.FaceAt)) return false;
            Vec Ends[4]{};
            for (int I=0;I<4;++I)
            {
                const Vec A=Position(P[I]),B=Position(P[(I+1)%4]);
                const auto Range=Ledger.equal_range(std::minmax(A,B));
                int Hits=0;
                for (auto It=Range.first;It!=Range.second;++It)
                {
                    const Quad& Side=Quads[It->second.first];
                    if (Side.FaceAt==Front.FaceAt) continue;
                    const int K=It->second.second;
                    if (Position(Side.P[K])!=B || !Take(Side.FaceAt)) return false;
                    Shoulder[I]=Side.P[K];
                    Rim[I]=Position(Side.P[(K+2)%4]);
                    Ends[I]=Position(Side.P[(K+3)%4]);
                    const double Shade=Shoulder[I].Colour[0]/P[I].Colour[0];
                    if (Shade<.29 || Shade>.985 || Length(Delta(A,Rim[I]))>5.) return false;
                    if (Shade<.45) ++Shadows;
                    ++Hits;
                }
                if (Hits!=1) return false;
            }
            for (int I=0;I<4;++I)
                if (Ends[I]!=Rim[(I+1)%4] || std::abs(Rim[I][2]-47.-(Course+I/2)*805./27.)>.04)
                    return false;
            return Shadows==1;
        }

        Vec Carve(double U,double V,bool Street) const
        {
            const Vec A=Mix(Position(P[0]),Position(P[3]),V);
            const Vec B=Mix(Position(P[1]),Position(P[2]),V);
            const Vec Face=Mix(A,B,U);
            const auto Radius=[](Vec Q){return std::hypot(Q[0],Q[1]);};
            // Retain part of the straight dressing. Never extend past
            // the larger of the two original corner radii.
            const double Arc=Blend(Radius(A),Radius(B),U)-Radius(Face);
            const double X=U*Width,Y=V*Height;
            const double Margin=std::min({X,Width-X,Y,Height-Y});
            const double Broad=std::sin(.134*X+.14*Y+Seed)*std::cos(.182*Y-.067*X-Seed);
            const double Pits=std::sin(.404*X+.29*Y-Seed)*std::cos(.317*Y+.11*X);
            const double RimDepth=.29+.068*Broad+.048*Pits;
            const double Lip=Ease(0.,1.96+.43*Broad,Margin);
            double HeightCm=Arc*.61+(.174*Broad+.102*Pits-.139)*Lip-RimDepth*(1.-Lip);
            if (!Street)
            {
                const double Chips=std::sin(.86*X+.331*Y+Seed)*std::sin(.91*Y-.17*X);
                HeightCm+=.042*Chips-.12*Ease(.52,1.,Chips)*(1.-Lip);
            }
            return Add(Face,NormalOut,std::min(HeightCm,Arc));
        }
    };

    static bool Survey(const KoopGeometry::View& Source,std::vector<Block>& Blocks,std::vector<Slab>& Slabs,
                       std::vector<unsigned char>& Taken)
    {
        if (Source.Vertices!=8500 || Source.Indices!=12750) return false;
        std::vector<Quad> Quads;
        Joints Ledger;
        for (Id I=0;I<Source.Indices;I+=6)
        {
            Quad Q;
            if (!Q.Read(Source,I)) return false;
            for (int J=0;J<4;++J)
            {
                const Point& P=Q.P[J];
                if (P.UV[0]!=0 || P.UV[1]!=0 || P.Tags[0]!=0 || P.Tags[1]!=0 ||
                    P.Colour[3]!=1 || P.Colour[0]<.02 || P.P[2]<-.01f || P.P[2]>917.01 ||
                    std::hypot(P.P[0],P.P[1])>387. || std::abs(Length(Normal(P))-1.)>.01) return false;
                for (int K=0;K<3;++K)
                    if (P.Colour[K]!=Q.P[0].Colour[K] || P.Colour[K]<0 || P.Colour[K]>1) return false;
                const Vec A=Position(P),B=Position(Q.P[(J+1)%4]);
                Ledger.emplace(std::minmax(A,B),std::make_pair(Id(Quads.size()),J));
            }
            Quads.push_back(Q);
        }
        Taken.assign(Source.Indices/3,0);
        int Rows[27]{};
        for (const auto& Q:Quads)
        {
            Block Stone;
            if (!Stone.Measure(Q)) continue;
            if (Blocks.size()>=362 || !Stone.Match(Q,Ledger,Quads,Taken)) return false;
            ++Rows[Stone.Course];
            Blocks.push_back(Stone);
        }
        for (int I=0;I<27;++I)
            if (Rows[I]<11 || Rows[I]>15 || (I>=12 && I<=14 && Rows[I]!=13)) return false;
        return Blocks.size()==362 && Separate(Quads,Taken,Slabs);
    }

    static double Cut(int I,int Count)
    {
        const double T=double(I)/Count;
        return .27*T+.73*T*T*(3.-2.*T);
    }

    bool BuildBlock(const Block& Stone,bool Street)
    {
        const int W=Street ? 11 : 36,H=Street ? 6 : 18,Return=Street ? 2 : 5;
        const double X=80.+59.*std::sin(Stone.Seed),Y=80.+63.*std::cos(Stone.Seed*1.17);
        std::vector<Point> Points;
        Points.reserve((W+1)*(H+1));
        auto PointAt=[&](int I,int J)
        {
            return Stone.Carve(Cut(I,W),Cut(J,H),Street);
        };
        for (int J=0;J<=H;++J) for (int I=0;I<=W;++I)
        {
            const double U=Cut(I,W),V=Cut(J,H);
            const auto P=PointAt(I,J);
            const double Edge=std::min(Stone.Width*std::min(U,1.-U),Stone.Height*std::min(V,1.-V));
            const double Vein=std::sin(P[2]*.087+Stone.Seed+P[1]*.039)*std::cos(P[0]*.151-P[2]*.048);
            Point Sample=AtPoint(Stone.P[0],P,X+U*Stone.Width,Y+V*Stone.Height,0.,0.);
            const double Factor=(.88+.12*Ease(0.,2.,Edge))*(1.+.086*Vein);
            for (int K=0;K<3;++K) Sample.Colour[K]=float(Sample.Colour[K]*Factor);
            KoopGraniteWear::Stain(Sample,Stone.Seed);
            Points.push_back(Sample);
        }
        // The reader returns source winding. Determine orientation from
        // geometry in centimetres before constructing either smooth grid.
        auto Forward=[](const std::vector<Point>& Grid,int Stride,Vec Out)
        {
            const Vec A=Position(Grid[0]);
            return Dot(Cross(Delta(Position(Grid[1]),A),Delta(Position(Grid[Stride]),A)),Out)>0.;
        };
        if (!Grid(W+1,H+1,Points,Forward(Points,W+1,Stone.NormalOut))) return false;
        for (int K=0;K<4;++K)
        {
            const bool Upright=(K%2)==1;
            const int Columns=Upright ? H : W;
            const int A=K<2 ? K : (K+1)%4,B=K<2 ? (K+1)%4 : K;
            Points.clear();
            for (int J=0;J<=Return;++J) for (int I=0;I<=Columns;++I)
            {
                const double S=Cut(I,Columns),T=double(J)/Return;
                const Vec Front=PointAt(Upright ? (K==1 ? W : 0) : I,Upright ? I : (K==0 ? 0 : H));
                const Vec Back=I==0 ? Stone.Rim[A] : I==Columns ? Stone.Rim[B] :
                    Mix(Stone.Rim[A],Stone.Rim[B],S);
                const double Run=T*Length(Delta(Back,Front));
                Vec At=J==Return ? Back : Mix(Front,Back,T);
                // At the turn from 2*pi to zero, the source sine sometimes
                // differs from zero by less than a picometre.
                for (double& Axis:At) if (std::abs(Axis)<1.e-8) Axis=0.;
                const double U=Upright ? (K==1 ? Stone.Width+Run : -Run) : Stone.Width*S;
                const double V=Upright ? Stone.Height*S : (K==0 ? -Run : Stone.Height+Run);
                Point Sample=AtPoint(Stone.Shoulder[K],At,X+U,Y+V,0.,0.);
                // Soften the meeting of the lit shoulder and the deep joint.
                for (int L=0;L<3;++L)
                    Sample.Colour[L]=float(Blend(Stone.P[0].Colour[L]*.88,Sample.Colour[L],Ease(0.,.7,T)));
                KoopGraniteWear::Stain(Sample,Stone.Seed);
                Points.push_back(Sample);
            }
            if (!Grid(Columns+1,Return+1,Points,Forward(Points,Columns+1,Normal(Stone.Shoulder[K])))) return false;
        }
        return true;
    }

public:
    Id Retained=0,EndOfCourses=0;
    bool Form(const KoopGeometry::View& Source,bool Street=false)
    {
        *this=Observatory{};
        std::vector<Block> Blocks;
        std::vector<unsigned char> Taken;
        std::vector<Slab> Slabs;
        if (!Survey(Source,Blocks,Slabs,Taken)) return false;
        Retain(Source,Taken);
        Retained=Indices;
        for (const auto& Stone:Blocks)
        {
            if (BuildBlock(Stone,Street)) continue;
            *this=Observatory{};
            return false;
        }
        EndOfCourses=Indices;
        for (const auto& Piece:Slabs)
        {
            if (Dress(Piece,Street)) continue;
            *this=Observatory{};
            return false;
        }
        return true;
    }
};
}
