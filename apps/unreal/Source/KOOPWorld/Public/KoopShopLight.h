#pragma once
#include "KoopMesh.h"
#include <algorithm>
#include <array>
#include <vector>

// The shop mesh already carries the facade's original UVs and both trades.
// No second business list, sign lookup, saved state or additional wire data.
namespace KoopShop
{
constexpr int Limit=8;
constexpr float Reach=2400.f, Radius=1040.f, Pitch=33.f, Cone=53.f;
static_assert(Pitch+Cone<90.f); // Every emitted ray stays in front of the pane.

inline float Fade(float T)
{
    T=std::clamp(T,0.f,1.f);
    return T*T*(3.f-2.f*T);
}

// src/night-windows-lit.js sample() and the integer hash in the UE facade.
inline float Sample(unsigned Seed,unsigned Bay,unsigned Floor)
{
    std::uint32_t H=(Seed+1u)*73856093u ^ Bay*19349663u ^ Floor*83492791u;
    H=(H^(H>>16u))*0x7feb352du;
    return float((H^(H>>15u))&65535u)/65536.f;
}

struct Schedule
{
    float Rate,Shutter,Glow;
    Schedule(float Night,float Retail)
    {
        const float Dusk=Fade((Night-.20f)/.72f);
        Rate=Retail*(.26f+.74f*Dusk*Dusk);
        Shutter=Night>.85f ? .22f-.17f*Fade((Retail-.80f)/.12f) : .05f;
        Glow=Night>.24f ? Fade((Night-.24f)/.70f) : 0.f;
    }
    bool Lit(unsigned Seed,unsigned Bay,unsigned Trade) const
    {
        return Glow>0 && (Trade==14 || (Sample(Seed,Bay,29)>Shutter && Sample(Seed,Bay,0)<=Rate));
    }
};

// One original A B C D panel, in local centimetres. Winding can flip.
// Orient the normal from the fitted edge to avoid amplified normal rounding.
struct Row
{
    float X,Y,Z,Height,NX,NY,Width;
    std::uint16_t First,Count;
    std::uint8_t Seed,Trades;
    bool Reverse;
};

class Fronts
{
    friend class Plan;
    std::vector<Row> Rows;
    float North0=1.e9f,North1=-1.e9f,East0=1.e9f,East1=-1.e9f;
public:
    std::size_t Size() const { return Rows.size(); }
    void Read(const KoopGeometry::View& Mesh)
    {
        if (Mesh.Vertices%4 || Mesh.Indices/6!=Mesh.Vertices/4 || Mesh.Indices%6) return;
        for (std::uint32_t I=0;I<Mesh.Vertices && Rows.size()<32768;I+=4)
        {
            const auto A=Mesh.At(I), B=Mesh.At(I+1), C=Mesh.At(I+2), D=Mesh.At(I+3);
            // Old untagged meshes, trim and upper floors do not radiate.
            const float Block=A.Tags[0], Code=A.Tags[1], First=A.UV[0], Count=B.UV[0]-First;
            if (Block<1 || Block>64 || Code<2 || Code>257 || First<0 || First>8192 ||
                Count<1 || Count>256 || Block!=std::round(Block) || Code!=std::round(Code) ||
                First!=std::round(First) || Count!=std::round(Count) ||
                A.UV[1]!=0 || B.UV[1]!=0 || C.UV[1]<=0 || D.UV[1]!=C.UV[1] ||
                C.UV[0]!=B.UV[0] || D.UV[0]!=First || std::abs(A.N[2])>.45f) continue;
            const auto Matches=[&](const KoopGeometry::Vertex& V)
            {
                return V.Tags[0]==Block && V.Tags[1]==Code &&
                    std::abs(V.P[0])<300000 && std::abs(V.P[1])<300000 && std::abs(V.P[2])<400000;
            };
            if (!Matches(A) || !Matches(B) || !Matches(C) || !Matches(D)) continue;
            const auto J=I/4*6;
            const bool Flip=Mesh.Index(J+1)==I+2;
            if (Mesh.Index(J)!=I || Mesh.Index(J+1)!=I+(Flip?2:1) || Mesh.Index(J+2)!=I+(Flip?1:2) ||
                Mesh.Index(J+3)!=I || Mesh.Index(J+4)!=I+(Flip?3:2) || Mesh.Index(J+5)!=I+(Flip?2:3)) continue;
            const float DX=B.P[0]-A.P[0],DY=B.P[1]-A.P[1];
            const float Length=std::sqrt(DX*DX+DY*DY), Width=Length/Count;
            const float Facing=DY*A.N[0]-DX*A.N[1], Height=D.P[2]-A.P[2];
            if (Width<240 || Width>900 || Length<260 || Height<180 || Height>700 ||
                std::abs(Facing)<Length*.95f || std::abs(B.P[2]-A.P[2])>1 ||
                std::abs(C.P[2]-D.P[2])>1 || std::abs(D.P[0]-A.P[0])>1 || std::abs(D.P[1]-A.P[1])>1 ||
                std::abs(C.P[0]-B.P[0])>1 || std::abs(C.P[1]-B.P[1])>1) continue;
            const float Inv=(Facing<0 ? -1.f : 1.f)/Length;
            Rows.push_back({(A.P[0]+B.P[0])*.5f,(A.P[1]+B.P[1])*.5f,A.P[2],Height,
                DY*Inv,-DX*Inv,Width,std::uint16_t(First),std::uint16_t(Count),
                std::uint8_t((unsigned(Block)-1u)>>1u),std::uint8_t(Code-2),Facing<0});
            North0=std::min(North0,std::min(A.P[0],B.P[0]));
            North1=std::max(North1,std::max(A.P[0],B.P[0]));
            East0=std::min(East0,std::min(A.P[1],B.P[1]));
            East1=std::max(East1,std::max(A.P[1],B.P[1]));
        }
    }
};

struct Emitter
{
    float X,Y,Z,NX,NY,Power,Tint,Range;
};

// All coordinates below are relative to the current frame origin. No row
// pointers survive collection, including when a tile is retired in flight.
class Plan
{
    struct Candidate { Emitter Lamp; float Score; };
    std::array<Candidate,Limit+1> Best{};
    std::array<Row,256> Nearby{};
    int Count=0,Places=0,Budget=0;
    float X=0,Y=0,Z=0,FX=0,FY=0;
    Schedule Clock{0,0};

    void Offer(Emitter Lamp)
    {
        const float DX=X-Lamp.X,DY=Y-Lamp.Y,DZ=Z-Lamp.Z;
        const float Distance=std::sqrt(DX*DX+DY*DY+DZ*DZ);
        // Continuous heading penalty from shop-spill.js, no hard frustum cut.
        const float Score=Distance+.86f*std::max(0.f,.72f*Distance+FX*DX+FY*DY)
            +2.f*std::max(0.f,std::abs(DZ)-500.f);
        if (Score>=Reach || (Count>Budget && Score>=Best[Budget].Score)) return;
        for (int I=0;I<Count;++I)
        {
            const auto& A=Best[I].Lamp;
            if (std::abs(A.X-Lamp.X)<5 && std::abs(A.Y-Lamp.Y)<5 && std::abs(A.Z-Lamp.Z)<10 &&
                A.NX*Lamp.NX+A.NY*Lamp.NY>.99f) return;
        }
        // A shuttered or unlit opposite storefront still blocks light.
        // Clip the unshadowed lobe before the nearest intervening pane.
        for (int I=0;I<Places;++I)
        {
            const Row& Wall=Nearby[I];
            const float A=Lamp.X-Wall.X,B=Lamp.Y-Wall.Y;
            const float Side=A*Wall.NX+B*Wall.NY, Along=B*Wall.NX-A*Wall.NY;
            const float Half=Wall.Width*Wall.Count*.5f;
            const float End=DX*Wall.NX+DY*Wall.NY;
            if (Side*End<0 && std::abs(Side)<std::abs(End))
            {
                const float T=-Side/End, H=Lamp.Z+T*DZ-Wall.Z;
                if (H>=0 && H<=Wall.Height && std::abs(Along+T*(DY*Wall.NX-DX*Wall.NY))<Half) return;
            }
            if (Lamp.Z<Wall.Z || Lamp.Z>Wall.Z+Wall.Height) continue;
            const float U=std::clamp(Along,-Half,Half);
            const float VX=-A-U*Wall.NY,VY=-B+U*Wall.NX;
            if (VX*Lamp.NX+VY*Lamp.NY<=0) continue;
            const float D2=VX*VX+VY*VY;
            if (D2<Lamp.Range*Lamp.Range) Lamp.Range=std::sqrt(D2);
        }
        if (Lamp.Range<180) return;
        Lamp.Power*=Fade((Lamp.Range-180)/200.f);
        int At=std::min(Count,Budget);
        while (At && Best[At-1].Score>Score) { Best[At]=Best[At-1]; --At; }
        Best[At]={Lamp,Score};
        Count=std::min(Count+1,Budget+1);
    }

    void Select(const Row& Face)
    {
        const float Front=(X-Face.X)*Face.NX+(Y-Face.Y)*Face.NY;
        if (Front<=25) return;
        // litFronts() splits long facades at ten bays before merging lit
        // panes into roughly 5 m patches. Keep original UV parity if flipped.
        const int Step=std::max(1,int(std::round(500.f/Face.Width)));
        for (int K=0;K<Face.Count;K+=10)
        {
            const int N=std::min(10,int(Face.Count)-K);
            for (int I=0;I<N;I+=Step)
            {
                int Lit=0;
                float Along=0,Tint=0;
                for (int J=I;J<std::min(I+Step,N);++J)
                {
                    const int Index=K+(Face.Reverse ? N-1-J : J);
                    const unsigned Bay=Face.First+Index;
                    if (!Clock.Lit(Face.Seed,Bay,(Face.Trades>>(4*(Bay&1)))&15)) continue;
                    Along+=float(Index)+.5f;
                    Tint+=Sample(Face.Seed,Bay,31);
                    ++Lit;
                }
                if (!Lit) continue;
                Along=(Along/Lit-Face.Count*.5f)*Face.Width*(Face.Reverse ? -1.f : 1.f);
                // Original panel anchor (lamp-sources.js), 25 cm outside,
                // 1.8 m high. Photometry is a visual estimate for UE.
                const float Gain=Clock.Glow*Fade((Front-25)/100.f)*std::min(1.f,Lit*Face.Width/450.f);
                Offer({Face.X-Face.NY*Along+25*Face.NX,Face.Y+Face.NX*Along+25*Face.NY,
                    Face.Z+180,Face.NX,Face.NY,Gain,Tint/Lit,Radius});
            }
        }
    }
public:
    void Begin(float North,float East,float Up,float AheadX,float AheadY,float Night,float Retail,int Max)
    {
        X=North; Y=East; Z=Up; FX=AheadX; FY=AheadY;
        Clock=Schedule(Night,Retail);
        Budget=Clock.Glow>0 ? std::clamp(Max,0,Limit) : 0;
        Count=Places=0;
    }
    void Gather(const Fronts& Tile,float ShiftX,float ShiftY)
    {
        constexpr float Range=Reach+Radius;
        const float A=X-ShiftX,B=Y-ShiftY;
        if (!Budget || A<Tile.North0-Range || A>Tile.North1+Range ||
            B<Tile.East0-Range || B>Tile.East1+Range) return;
        for (const Row& Source:Tile.Rows)
        {
            if (Places>=int(Nearby.size())) break;
            const float DX=A-Source.X,DY=B-Source.Y;
            if (std::abs(DX*Source.NX+DY*Source.NY)>Range ||
                std::abs(DY*Source.NX-DX*Source.NY)>Range+Source.Width*Source.Count*.5f ||
                std::abs(Z-Source.Z)>Range) continue;
            Row& R=Nearby[Places++];
            R=Source; R.X+=ShiftX; R.Y+=ShiftY;
        }
    }
    template<class Show> int Present(Show Draw)
    {
        for (int I=0;I<Places;++I) Select(Nearby[I]);
        const float Cut=Count>Budget ? Best[Budget].Score : Reach;
        const float Soft=std::max(320.f,Cut*.2f);
        int Used=0;
        for (int I=0;I<std::min(Count,Budget);++I)
        {
            Emitter Source=Best[I].Lamp;
            Source.Power*=Fade((Cut-Best[I].Score)/Soft);
            if (Source.Power>.001f) Draw(Used++,Source);
        }
        return Used;
    }
};
}
