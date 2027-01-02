#pragma once
#include "KoopFrame.h"
#include "KoopStreetLight.h"

// Local site lamps are part of the KWR1 box mesh. Read only the fitted
// solid groups emitted by park-sites, yard-fittings, maritime and lane-lamps. The
// display ship, 1.4 plaza lenses and unrelated trim have no ground pool.
// Mesh views borrow the packet until Finish on the same region worker.
namespace KoopStreet
{
class SiteLamps
{
    using View=KoopGeometry::View;
    using Vertex=KoopGeometry::Vertex;
    using Surface=KoopLive::Surface;
    static constexpr int Side=64,Cell=2500,Margin=30000;
    static constexpr float Pad=1250.f;
    struct Box
    {
        float N,E,H,Width,Height,Depth,Sin,Cos;
    };
    struct Source
    {
        Emitter Head;
        float Sin,Cos,Floor=0,Clearance2=Pad*Pad;
        int Link=-1;
    };
    std::array<View,9> Ground{};
    std::vector<View> Walls;
    std::vector<Source> Rows;
    bool Closed=false;

    // Require the actual 24 positions and the indexed sides of a unit
    // BoxGeometry, including the post below a cap or its arm. An arbitrary
    // glow tag, fractured box or isolated lamp head cannot emit a pool.
    static bool Close(float A,float B) { return std::abs(A-B)<.055f; }
    static bool ReadBox(const View& M,unsigned I,float Tag,Box& B,bool Slab=false)
    {
        if (I+24>M.Vertices) return false;
        const auto A=M.At(I),D=M.At(I+1),Y=M.At(I+2),W=M.At(I+5);
        const float DN=A.P[0]-D.P[0],DE=A.P[1]-D.P[1];
        const float WN=A.P[0]-W.P[0],WE=A.P[1]-W.P[1];
        const float Depth=std::sqrt(DN*DN+DE*DE),Width=std::sqrt(WN*WN+WE*WE);
        const float Height=A.P[2]-Y.P[2];
        if (!(Depth>1 && Depth<(Slab?1420:130) && Width>1 && Width<(Slab?1500:50) &&
            Height>1 && Height<(Slab?720:680) &&
            std::abs(A.P[0])<125000 && std::abs(A.P[1])<125000 && std::abs(A.P[2])<320000 &&
            Close((DN*WN+DE*WE)/std::max(Width,Depth),0))) return false;
        constexpr unsigned Corner[24]={0,4,2,6,5,1,7,3,5,4,1,0,3,2,7,6,1,0,3,2,4,5,6,7};
        for (unsigned K=0;K<24;++K)
        {
            const auto V=M.At(I+K);
            const unsigned C=Corner[K];
            if (V.Tags[0]!=(Slab?33:32) || V.Tags[1]!=Tag ||
                !Close(V.P[0],A.P[0]-(C&1?WN:0)-(C&4?DN:0)) ||
                !Close(V.P[1],A.P[1]-(C&1?WE:0)-(C&4?DE:0)) ||
                !Close(V.P[2],A.P[2]-(C&2?Height:0))) return false;
        }
        constexpr unsigned Index[6]={0,2,1,2,3,1};
        for (unsigned K=0;K<36;++K)
            if (M.Index((I/24)*36+K)!=I+4*(K/6)+Index[K%6]) return false;
        B={A.P[0]-.5f*(DN+WN),A.P[1]-.5f*(DE+WE),A.P[2]-.5f*Height,
            Width,Height,Depth,DE/Depth,-DN/Depth};
        return true;
    }
    static bool Aligned(const Box& A,const Box& B,float Offset)
    {
        const float X=A.N-B.N,Y=A.E-B.E;
        return Close(std::sqrt(X*X+Y*Y),Offset);
    }
    // sea-walls.js builds a stone apron over an otherwise submerged
    // slope. The supporting surface here is the actual top of that block,
    // not the DEM behind it. A plank, beacon or detached railing does not
    // qualify. Fit the original 4 x 3 m pool inside the two shore edges.
    static bool Apron(const View& M,unsigned I,const Box& Lamp,Source& S)
    {
        // Apron, at least one post, two rail bars, pole, arm, head. A
        // diagonal 10 m terrain cell fits at most six posts at 2.5 m.
        for (unsigned K=6;K<=11 && K*24<=I;++K)
        {
            const unsigned Start=I-K*24;
            if (M.At(Start).Tags[0]!=33) continue;
            Box Deck;
            if (!ReadBox(M,Start,0,Deck,true) || !Close(Deck.H-.5f*Deck.Height,-150) ||
                !Close(Deck.Sin,Lamp.Sin) || !Close(Deck.Cos,Lamp.Cos)) return false;
            S.Floor=Deck.H+.5f*Deck.Height;
            if (S.Floor<125.9f || S.Floor>566.1f || !Close(Lamp.H-S.Floor,485)) return false;
            const float DN=Lamp.N-Deck.N,DE=Lamp.E-Deck.E;
            const float Lateral=.5f*Deck.Width-std::abs(DN*Deck.Sin+DE*Deck.Cos);
            const float Edge=.5f*Deck.Depth-std::abs(-DN*Deck.Cos+DE*Deck.Sin);
            for (const float K0:{1.f,.75f,.5f})
            {
                if (Lateral<400.f*K0 || Edge<300.f*K0) continue;
                S.Head.Spread=K0;
                S.Clearance2=std::min(Lateral*Lateral,Edge*Edge);
                return true;
            }
            return false;
        }
        return false;
    }
    struct Kit
    {
        Fitting Type;
        float W,H,D,Post,Height,Arm,Length,Reach,Drop,Tag;
    };
    static constexpr Kit Kits[]={
        {Fitting::Park,       36,16,36,14,420,6, 60, 55,10,8},
        {Fitting::Yard,       42,16,28,16,650,8,120,115, 8,9},
        {Fitting::Shore,      28,16,42,14,500,8,100,100,10,9},
        {Fitting::Promenade,  40,14,26,14,460,8,100, 95,10,9},
        // Float32 source tags distinguish lookalike kits before GPU UV packing.
        {Fitting::Lane,       34,14,26,12,450,7, 60, 60,13,9+1.f/1024},
        {Fitting::Plaza,      42,16,28,16,650,8,120,120,15,9+2.f/1024},
        {Fitting::Footpath,   42,16,28,12,420,8, 80, 80,15,9+3.f/1024},
        {Fitting::Village,    42,16,28,10,300,8, 50, 50,15,9+4.f/1024},
        {Fitting::Garden,     42,16,28,12,420,8, 80, 80,15,9+5.f/1024}
    };
    void Boxes(const View& M)
    {
        if (M.Vertices%24 || M.Indices!=M.Vertices/24*36) return;
        for (unsigned I=24;I<M.Vertices && Rows.size()<4096;I+=24)
        {
            const auto V=M.At(I);
            const float Tag=V.Tags[1];
            if (V.Tags[0]!=32 || !(Tag==8 || (Tag>=9 && Tag<=9+5.f/1024))) continue;
            Box Head,Post,Arm;
            if (!ReadBox(M,I,Tag,Head) || !ReadBox(M,I-24,0,Arm)) continue;
            const Kit* Match=nullptr;
            for (const auto& K:Kits) if (Tag==K.Tag &&
                Close(Head.Width,K.W) && Close(Head.Height,K.H) && Close(Head.Depth,K.D)) Match=&K;
            if (!Match) continue;
            const auto& K=*Match;
            const bool Park=K.Type==Fitting::Park;
            const bool Cap=K.Type==Fitting::Yard && Close(Arm.Height,600);
            if (Cap)
            {
                Post=Arm;
                if (!Close(Post.Width,12) || !Close(Post.Depth,12) ||
                    !Aligned(Head,Post,0) || !Close(Head.H-Post.H,308)) continue;
            }
            else
            {
                if (I<48 || !ReadBox(M,I-48,0,Post) || !Close(Arm.Width,K.Arm) ||
                    !Close(Arm.Height,K.Arm) || !Close(Arm.Depth,K.Length) ||
                    !Close(Post.Width,K.Post) || !Close(Post.Depth,K.Post) ||
                    !(Park ? Post.Height>=419.95f && Post.Height<485 : Close(Post.Height,K.Height)) ||
                    !Aligned(Head,Post,K.Reach) || !Aligned(Arm,Post,K.Length*.5f) ||
                    !Aligned(Head,Arm,K.Reach-K.Length*.5f) || !Close(Head.H-Arm.H,-K.Drop) ||
                    !Close(Arm.H-Post.H,Post.Height*.5f-5)) continue;
            }
            // The light exits three centimetres under the lower lens. The
            // head and its pole stay exactly where the source placed them.
            const auto Type=Cap?Fitting::YardCap:K.Type;
            Source S={{Head.N,Head.E,Head.H-.5f*K.H-3.f,Type,1.f},Park?0.f:Head.Sin,Park?1.f:Head.Cos};
            if (Type==Fitting::Shore && !Apron(M,I,Head,S)) continue;
            Rows.push_back(S);
        }
    }

    // Sample the original KWR triangle split in local centimetres, even
    // when a 9 m pool crosses into a neighbour present in an inspection.
    bool Sample(float N,float E,float& H) const
    {
        const int X=int(std::floor(E*.00001f)),Z=int(std::floor(-N*.00001f));
        if (X< -1 || X>1 || Z< -1 || Z>1) return false;
        const auto& M=Ground[4+Z*3+X];
        if (!M.Vertices) return false;
        const float X0=E-100000.f*X,Z0=-N-100000.f*Z;
        const int I=int(X0/1000.f),J=int(Z0/1000.f);
        if (I<0 || I>=100 || J<0 || J>=100) return false;
        const float U=(X0-1000.f*I)*.001f,V=(Z0-1000.f*J)*.001f;
        const unsigned K=J*101+I,F=(J*100+I)*6;
        const bool Split=M.Index(F+2)==K+102;
        if (M.Index(F)!=K || M.Index(F+1)!=K+101 || M.Index(F+2)!=(Split?K+102:K+1) ||
            M.Index(F+3)!=(Split?K:K+1) || M.Index(F+4)!=(Split?K+102:K+101) ||
            M.Index(F+5)!=(Split?K+1:K+102)) return false;
        float Values[4];
        for (unsigned T=0;T<4;++T)
        {
            const auto P=M.At(K+101*(T/2)+T%2);
            if (P.P[0]!=-100000.f*Z-1000.f*(J+int(T/2)) || P.P[1]!=100000.f*X+1000.f*(I+int(T%2)) ||
                std::abs(P.P[2])>320000) return false;
            Values[T]=P.P[2];
        }
        const auto [A,B,C,D]=Values;
        if (Split) H=U>V ? A+(B-A)*U+(D-B)*V : A+(D-C)*U+(C-A)*V;
        else H=U+V<=1.f ? A+(B-A)*U+(C-A)*V : D+(C-D)*(1.f-U)+(B-D)*(1.f-V);
        return true;
    }
    bool Pool(Source& S) const
    {
        const auto Type=S.Head.Type;
        const float N=float(S.Head.North),E=float(S.Head.East);
        float GroundHeight;
        if (!Sample(N,E,GroundHeight)) return false;
        if (Type==Fitting::Shore) return GroundHeight<=S.Floor+35.f && S.Floor-GroundHeight<570.f;
        S.Floor=GroundHeight;
        const float H=float(S.Head.Up)-S.Floor;
        const bool Wide=Type==Fitting::Village || Type==Fitting::Garden;
        const bool Path=Type==Fitting::Promenade || Type==Fitting::Footpath;
        const float Target=Type==Fitting::Park?394.f:Type==Fitting::YardCap?597.f:
            Type==Fitting::Promenade?435.f:Type==Fitting::Lane?422.f:Type==Fitting::Plaza?619.f:
            Type==Fitting::Village?269.f:Type==Fitting::Footpath || Type==Fitting::Garden?389.f:626.f;
        if (std::abs(H-Target)>40.f) return false;
        // Same eight point poolAt test as the source sites. The original
        // 29 cm lift only prevents depth fighting on a transparent quad.
        constexpr float Diagonal=.7071067812f;
        constexpr float Ring[8]={1,Diagonal,0,-Diagonal,-1,-Diagonal,0,Diagonal};
        const float Across=Type==Fitting::Park?600.f:Path?800.f:Type==Fitting::Lane?450.f:Wide?1100.f:900.f;
        for (float Scale:{1.f,.8f,.6f,.45f,.3f})
        {
            if (Scale<.45f && !Wide) break;
            const float R=Across*Scale;
            const float Depth=(Path?600.f:Wide?900.f:Across)*Scale;
            bool Flat=true;
            for (int J=0;J<8;++J)
            {
                const float U=R*Ring[J],V=Depth*Ring[(J+6)%8];
                float Y;
                if (!Sample(N+U*S.Sin-V*S.Cos,E+U*S.Cos+V*S.Sin,Y) || std::abs(Y-S.Floor)>35.f)
                {
                    Flat=false;
                    break;
                }
            }
            if (Flat)
            {
                S.Head.Spread=Scale;
                return true;
            }
        }
        return false;
    }

    static int Bin(float Value)
    {
        return int(std::clamp((Value+Margin)/Cell,0.f,float(Side-1)));
    }
    static float Distance2(const Emitter& P,const Vertex& A,const Vertex& B)
    {
        const double X=B.P[0]-A.P[0],Y=B.P[1]-A.P[1],L=X*X+Y*Y;
        const double U=P.North-A.P[0],V=P.East-A.P[1];
        const double T=L>0 ? std::clamp((X*U+Y*V)/L,0.,1.) : 0.;
        return float((U-X*T)*(U-X*T)+(V-Y*T)*(V-Y*T));
    }
    // A downward cone can still cross a building before it reaches the
    // ground in the unshadowed band. Cap its largest possible horizontal
    // extent inside the attenuation sphere, independent of terrain slope.
    void Clip()
    {
        std::array<int,Side*Side> First;
        First.fill(-1);
        for (std::size_t I=0;I<Rows.size();++I)
        {
            auto& S=Rows[I];
            auto& Head=First[Bin(float(-S.Head.North))*Side+Bin(float(S.Head.East))];
            S.Link=Head;
            Head=int(I);
        }
        for (const auto& M:Walls) for (unsigned I=0;I<M.Indices;I+=3)
        {
            const auto A=M.At(M.Index(I)),B=M.At(M.Index(I+1)),C=M.At(M.Index(I+2));
            const float Low=std::min({A.P[2],B.P[2],C.P[2]}),High=std::max({A.P[2],B.P[2],C.P[2]});
            if (High-Low<30) continue;
            const float N0=std::min({A.P[0],B.P[0],C.P[0]})-Pad,N1=std::max({A.P[0],B.P[0],C.P[0]})+Pad;
            const float E0=std::min({A.P[1],B.P[1],C.P[1]})-Pad,E1=std::max({A.P[1],B.P[1],C.P[1]})+Pad;
            if (E0>125000 || E1< -25000 || N0>25000 || N1< -125000) continue;
            const int X0=Bin(E0),X1=Bin(E1),Z0=Bin(-N1),Z1=Bin(-N0);
            for (int Z=Z0;Z<=Z1;++Z) for (int X=X0;X<=X1;++X)
            for (int K=First[Z*Side+X];K>=0;K=Rows[K].Link)
            {
                auto& S=Rows[K];
                const auto& P=S.Head;
                if (P.North<N0 || P.North>N1 || P.East<E0 || P.East>E1 ||
                    P.Up<Low-10 || S.Floor>High-30) continue;
                S.Clearance2=std::min({S.Clearance2,Distance2(P,A,B),Distance2(P,B,C),Distance2(P,C,A)});
            }
        }
    }
public:
    void Read(Surface Type,const View& M)
    {
        if (Closed) return;
        if (Type==Surface::Terrain && M.Vertices==10201 && M.Indices==60000)
        {
            const auto A=M.At(0);
            if (std::abs(A.P[0])>100000 || std::abs(A.P[1])>100000) return;
            const int X=int(A.P[1]/100000.f),Z=int(-A.P[0]/100000.f);
            if (A.P[0]==-100000.f*Z && A.P[1]==100000.f*X) Ground[4+Z*3+X]=M;
        }
        else if (Type==Surface::Model) Boxes(M);
        else if (Type==Surface::Wall || Type==Surface::Glass || Type==Surface::Shop) Walls.push_back(M);
    }
    template<class Add> void Finish(Add Emit)
    {
        if (Closed) return;
        Closed=true;
        std::size_t Count=0;
        for (auto& S:Rows) if (Pool(S)) Rows[Count++]=S;
        Rows.resize(Count);
        if (Rows.empty()) return;
        if (!Walls.empty()) Clip();
        for (auto& S:Rows)
        {
            auto& P=S.Head;
            const auto Config=Beam(P.Type);
            const float Gap=std::sqrt(S.Clearance2)-15.f;
            if (Gap<90.f) continue;
            if (Gap<Config.Radius)
            {
                const float Spread=std::asin(Gap/Config.Radius)*57.29577951f/Config.Outer;
                P.Spread=std::min(P.Spread,Spread);
                if (P.Spread<.18f) continue;
            }
            Emit(P);
        }
    }
};
}
