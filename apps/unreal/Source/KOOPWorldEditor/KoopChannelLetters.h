#pragma once

#include "KoopGateRelief.h"
#include <map>
#include <utility>

// public/props-ext/street-signs.js paints the front and two recessed
// impressions of each raised character. Keep all three, including their
// original winding, colour and night mask. Join only matching impressions.
namespace KoopChannelLetters
{
using KoopGate::Point;
using KoopGate::Id;
using KoopGate::Vec;
using KoopGate::Position;
using KoopGate::Normal;
using KoopGate::Delta;
using KoopGate::Add;
using KoopGate::Dot;
using KoopGate::Cross;
using KoopGate::Length;
using KoopGate::Unit;

struct Sample { double X=0,Y=0; };
using Loop=std::vector<Sample>;
using Outline=std::vector<Loop>;
constexpr int Side=64;
constexpr double Cut=.42*255.;

inline double Distance2(Sample A,Sample B)
{
    return (A.X-B.X)*(A.X-B.X)+(A.Y-B.Y)*(A.Y-B.Y);
}

// Keep the topology of the small counters in a Hangul block. A turn can
// disappear only within a fraction of one source texel. Work iteratively.
inline Loop Reduce(const Loop& Ring)
{
    const int N=int(Ring.size())-1;
    if (N<5) return Ring;
    int Far=1;
    for (int I=2;I<N;++I) if (Distance2(Ring[0],Ring[I])>Distance2(Ring[0],Ring[Far])) Far=I;
    std::vector<std::pair<int,int>> Stack={{Far,N},{0,Far}};
    Loop Result={Ring[0]};
    while (!Stack.empty())
    {
        const auto [L,R]=Stack.back();
        Stack.pop_back();
        const auto A=Ring[L],B=Ring[R];
        const double X=B.X-A.X,Y=B.Y-A.Y,Size=std::max(1.e-12,X*X+Y*Y);
        double Error=.12*.12;
        int Split=0;
        for (int I=L+1;I<R;++I)
        {
            const auto P=Ring[I];
            const double T=std::clamp(((P.X-A.X)*X+(P.Y-A.Y)*Y)/Size,0.,1.);
            const double D=Distance2(P,{A.X+X*T,A.Y+Y*T});
            if (D>Error) { Error=D; Split=I; }
        }
        if (!Split) Result.push_back(B);
        else
        {
            Stack.emplace_back(Split,R);
            Stack.emplace_back(L,Split);
        }
    }
    return Result.size()>=4 ? Result : Ring;
}

// March the actual coverage threshold. A directed edge carries its ink
// on the left in UV coordinates. The same walk handles exterior rims,
// islands and holes. Never borrow a neighbouring glyph's edge pixels.
inline Outline Trace(const KoopTexture::View& Sheet,Id U,Id V)
{
    if (!Sheet.Pixels || Sheet.Mode!=3 || Sheet.Width!=4096 ||
        (Sheet.Height!=4096 && Sheet.Height!=8192) ||
        U>Sheet.Width-Side || V>Sheet.Height-Side || U%Side || V%Side || !(U || V)) return {};
    auto Value=[&](Id X,Id Y) { return double(Sheet.Pixels[U+X+Sheet.Width*(V+Y)])-Cut; };
    for (int I=0;I<Side;++I)
        if (Value(0,I)>0 || Value(I,0)>0 || Value(Side-1,I)>0 || Value(I,Side-1)>0) return {};
    constexpr int Plane=Side*Side;
    struct Link { Sample P; int Next=-1; };
    std::vector<Link> Nodes(2*Plane);
    for (int Y=0;Y<Side-1;++Y) for (int X=0;X<Side-1;++X)
    {
        const double A=Value(X,Y),B=Value(X+1,Y),C=Value(X+1,Y+1),D=Value(X,Y+1);
        const bool Solid[4]={A>0,B>0,C>0,D>0};
        if (Solid[0]==Solid[1] && Solid[1]==Solid[2] && Solid[2]==Solid[3]) continue;
        const int P=X+Side*Y;
        const int Edges[4]={P,P+1+Plane,P+Side,P+Plane};
        auto Join=[&](int I,int J)
        {
            if (!Solid[I]) std::swap(I,J);
            const int Key=Edges[I];
            auto& Start=Nodes[Key];
            const int L=Key%Side,T=Key%Plane/Side;
            const double F=Value(L,T),G=Key<Plane ? Value(L+1,T) : Value(L,T+1);
            const double Frac=F/(F-G);
            Start.P={L+.5+(Key<Plane ? Frac : 0.),T+.5+(Key<Plane ? 0. : Frac)};
            Start.Next=Edges[J];
        };
        int Pair[4],Count=0;
        for (int I=0;I<4;++I) if (Solid[I]!=Solid[(I+1)%4]) Pair[Count++]=I;
        if (Count==2) Join(Pair[0],Pair[1]);
        else if (A*C>B*D) { Join(0,1); Join(2,3); }
        else { Join(0,3); Join(1,2); }
    }
    Outline Shape;
    for (int I=0;I<2*Plane;++I) if (Nodes[I].Next>=0)
    {
        Loop Ring;
        int Index=I;
        do
        {
            auto& Node=Nodes[Index];
            if (Node.Next<0) return {};
            Ring.push_back(Node.P);
            Index=Node.Next;
            Node.Next=-1;
        } while (Index!=I);
        if (Ring.size()<3) return {};
        Ring.push_back(Ring.front());
        Shape.push_back(Reduce(Ring));
    }
    return Shape;
}

struct Plate
{
    Vec Origin{},U{},V{},Front{};
    Id Left=0,Top=0;
    bool Read(const KoopGeometry::View& Input,Id Index,const KoopTexture::View& Sheet)
    {
        Vec Corners[4];
        const auto A=Input.At(Index);
        if (std::abs(Length(Normal(A))-1.)>.015 || std::abs(A.N[2])>.01) return false;
        int Bits=0;
        for (Id I=0; I<4; ++I)
        {
            const auto P=Input.At(Index+I);
            if (Length(Delta(Normal(A),Normal(P)))>.001 ||
                P.UV[0]<0 || P.UV[0]>1 || P.UV[1]<0 || P.UV[1]>1) return false;
            const double X=P.UV[0]*Sheet.Width,Y=P.UV[1]*Sheet.Height;
            const int L=int(std::round(X)),T=int(std::round(Y));
            if (L%Side || T%Side || std::abs(L-X)>.14 || std::abs(T-Y)>.14) return false;
            if (I==0) { Left=Id(L); Top=Id(T); }
            Left=std::min(Left,Id(L)); Top=std::min(Top,Id(T));
        }
        if (!(Left || Top) || Left+Side>Sheet.Width || Top+Side>Sheet.Height) return false;
        for (Id I=0;I<4;++I)
        {
            const auto P=Input.At(Index+I);
            const int X=int(std::round(P.UV[0]*Sheet.Width))-int(Left);
            const int Y=int(std::round(P.UV[1]*Sheet.Height))-int(Top);
            if ((X!=0 && X!=Side) || (Y!=0 && Y!=Side)) return false;
            const int Key=(X ? 1 : 0)+(Y ? 2 : 0);
            Corners[Key]=Position(P);
            Bits|=1<<Key;
        }
        if (Bits!=15) return false;
        Origin=Corners[0]; Front=Unit(Normal(A));
        U=Delta(Corners[1],Origin);
        V=Delta(Corners[2],Origin);
        const double W=Length(U),H=Length(V);
        if (W<6. || H<6. || W>400. || H>400. || std::abs(Dot(U,V))>.002*W*H ||
            std::abs(Dot(U,Front))>.012*W || std::abs(Dot(V,Front))>.012*H ||
            Length(Delta(Add(Corners[1],V),Corners[3]))>.02) return false;
        U=Add({},U,1./Side); V=Add({},V,1./Side);
        return true;
    }
    Vec Project(Sample P) const { return Add(Add(Origin,U,P.X),V,P.Y); }

    // Source depths are d+raise, d+.55*raise and d+.15*raise. Matching
    // all corners rejects repeated words, flat print and offset shadows.
    bool Pair(const KoopGeometry::View& Input,Id Index,Id Step,Vec& Down) const
    {
        const auto A=Input.At(Index),B=Input.At(Index+Step),C=Input.At(Index+2*Step);
        if (B.Tags[0]!=0 || C.Tags[0]!=0 || A.UV[0]!=B.UV[0] || A.UV[1]!=B.UV[1]) return false;
        Down=Delta(Position(C),Position(A));
        const double Depth=-Dot(Down,Front);
        if (Depth<1. || Depth>17.1 || Length(Add(Down,Front,Depth))>.014*Depth+.01) return false;
        const auto Middle=Add({},Down,.45/.85);
        for (Id I=0;I<4;++I)
        {
            const auto P=Input.At(Index+I),Q=Input.At(Index+Step+I),R=Input.At(Index+2*Step+I);
            for (const auto& D:{Q,R})
                if (P.UV[0]!=D.UV[0] || P.UV[1]!=D.UV[1] || D.Tags[0]!=0 || D.Tags[1]!=A.Tags[1] ||
                    Length(Delta(Normal(A),Normal(D)))>.001) return false;
            if (Length(Delta(Add(Position(P),Middle),Position(Q)))>.015 ||
                Length(Delta(Add(Position(P),Down),Position(R)))>.015) return false;
        }
        return true;
    }
};

class Mesh : public KoopGate::Surface
{
    void Strip(Vec A,Vec B,Vec C,Vec D,Vec Facing,Vec Left,Vec Right,
               const Point& Start,const Point& End,Id Height)
    {
        const Vec Area=Cross(Delta(B,A),Delta(D,A));
        const bool Flip=Dot(Area,Facing)>0.;
        // Share the side normal through a curved stroke. Keep the
        // original turn at corners and the slope of the rolled lip.
        const Vec Tilt=Delta(Unit(Flip ? Area : Delta({},Area)),Facing);
        const Vec Ends[2]={Unit(Add(Left,Tilt)),Unit(Add(Right,Tilt))};
        const Id First=Vertices;
        Point P=Start;
        for (const auto& Corner:{A,B,C,D})
        {
            const auto I=Vertices-First;
            if (I==2) P=End;
            const auto& N=Ends[I==1 || I==2];
            for (int J=0;J<3;++J) { P.P[J]=float(Corner[J]); P.N[J]=float(N[J]); }
            // The book reserves (32,32) for solid faces. Reuse its finish,
            // age and the actual rim paint, with no extra emissive layers.
            P.UV[0]=32.f/4096.f; P.UV[1]=32.f/Height; P.Tags[0]=0;
            Place(P);
        }
        if (Flip) { Face(First,First+2,First+1); Face(First,First+3,First+2); }
        else { Face(First,First+1,First+2); Face(First,First+2,First+3); }
    }

    void Join(const Plate& Tile,const Loop& Ring,Vec Down,
              const Point& Rim,const Point& Base,Id Height)
    {
        struct Corner { Vec At,Out,Bevel; };
        std::vector<Corner> Edges;
        const auto Count=Ring.size()-1;
        Edges.reserve(Count);
        for (std::size_t I=0;I<Count;++I)
        {
            const auto A=Ring[I],B=Ring[I+1];
            const Vec Out=Add(Add({},Tile.U,(B.Y-A.Y)/Dot(Tile.U,Tile.U)),
                              Tile.V,(A.X-B.X)/Dot(Tile.V,Tile.V));
            Edges.push_back({Tile.Project(A),Unit(Out),{}});
        }
        // Cap the rolled edge by both neighbouring segment lengths. A
        // shared corner keeps the two strips joined at tight inside turns.
        const double Radius=std::min(.16,.17*std::min(Length(Tile.U),Length(Tile.V)));
        const Vec In=Add({},Down,Radius/Length(Down));
        for (std::size_t I=0;I<Count;++I)
        {
            const auto& Previous=Edges[(I+Count-1)%Count];
            auto& Here=Edges[I];
            const auto& Next=Edges[(I+1)%Count];
            const double Bound=.16*std::min(Length(Delta(Here.At,Previous.At)),Length(Delta(Next.At,Here.At)));
            const Vec Average=Add(Previous.Out,Here.Out);
            Here.Bevel=Add(In,Average,.5*std::min(Bound,Radius));
        }
        for (std::size_t I=0;I<Count;++I)
        {
            const auto& A=Edges[I];
            const auto& B=Edges[(I+1)%Count];
            const Vec L=Add(A.At,A.Bevel),R=Add(B.At,B.Bevel);
            const Vec More=Delta(Down,In);
            const Vec Previous=Edges[(I+Count-1)%Count].Out;
            const auto Smooth=[&](Vec Next)
            {
                return Dot(A.Out,Next)>.8 ? Unit(Add(A.Out,Next)) : A.Out;
            };
            const Vec Left=Smooth(Previous),Right=Smooth(B.Out);
            Strip(A.At,B.At,R,L,A.Out,Left,Right,Rim,Rim,Height);
            Strip(L,R,Add(R,More),Add(L,More),A.Out,Left,Right,Rim,Base,Height);
        }
    }

public:
    Id Letters=0;
    bool Form(const KoopGeometry::View& Input,const KoopTexture::View& Sheet)
    {
        if (Vertices || !Sheet.Pixels || Sheet.Mode!=3 || Sheet.Width!=4096 ||
            (Sheet.Height!=4096 && Sheet.Height!=8192) || Sheet.Pixels[32*4096+32]<250 ||
            !Input.Vertices || Input.Vertices%4 || Input.Vertices>500000 || Input.Indices>750000) return false;
        for (Id I=0;I<Input.Vertices;++I) Place(Input.At(I));
        // Some curved panels have collapsed faces removed. Recognise the
        // original four-corner text independently of its index offset.
        std::vector<unsigned char> Faces(Input.Vertices/4);
        for (Id I=0;I<Input.Indices;I+=3)
        {
            const Id A=Input.Index(I),B=Input.Index(I+1),C=Input.Index(I+2);
            Face(A,B,C);
            if (A%4==0 && B==A+1 && C==A+2) Faces[A/4]|=1;
            if (A%4==0 && B==A+2 && C==A+3) Faces[A/4]|=2;
        }
        std::map<Id,Outline> Seen;
        for (Id I=0;I<Input.Vertices;I+=4)
        {
            if (Faces[I/4]!=3) continue;
            Plate Tile;
            if (!Tile.Read(Input,I,Sheet)) continue;
            for (Id Step=4;Step<=4*64 && I+2*Step<Input.Vertices;Step+=4)
            {
                Vec Down;
                if (Faces[(I+Step)/4]!=3 || Faces[(I+2*Step)/4]!=3 || !Tile.Pair(Input,I,Step,Down)) continue;
                const Id Key=Tile.Left+Tile.Top*Sheet.Width;
                auto [It,Fresh]=Seen.try_emplace(Key);
                if (Fresh) It->second=Trace(Sheet,Tile.Left,Tile.Top);
                const auto& Shape=It->second;
                if (Shape.empty()) break;
                std::size_t Edges=0;
                for (const auto& Ring:Shape) Edges+=Ring.size()-1;
                if (Vertices+8*Edges>2400000) return false;
                for (const auto& Ring:Shape)
                    Join(Tile,Ring,Down,Input.At(I+Step),Input.At(I+2*Step),Sheet.Height);
                Faces[(I+Step)/4]=Faces[(I+2*Step)/4]=0;
                ++Letters;
                break;
            }
        }
        return Letters>0;
    }
};
}
