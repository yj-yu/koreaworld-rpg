#pragma once

#include "KoopFrame.h"
#include <algorithm>
#include <vector>

namespace KoopCrowd
{
// The existing street skeleton merges the toes into Foot.L and Foot.R.
// Build a small list of the shoes and calves once, in bind space. Do not
// change the source pose table or the actor's world transform.
struct ShoeBindings
{
    using U32=KoopLive::U32;
    struct Point { U32 Index,Side; float Weight; bool Sole; };
    std::vector<Point> Points;
    void Read(const std::vector<KoopGeometry::Vertex>& Rest)
    {
        float Ankle[2]{},Knee[2]{};
        for (U32 I=0;I<Rest.size();++I)
        {
            const auto& V=Rest[I];
            const U32 Joint=U32(V.UV[0])>>8;
            const bool Sole=Joint==16 || Joint==19;
            if (!Sole && Joint!=15 && Joint!=18) continue;
            const U32 Side=Joint>=18 ? 1u : 0u;
            float& High=Sole ? Ankle[Side] : Knee[Side];
            High=std::max(High,V.P[2]);
            Points.push_back({I,Side,1.f,Sole});
        }
        for (auto& P:Points) if (!P.Sole)
        {
            const U32 K=P.Side;
            const float T=std::clamp((Knee[K]-Rest[P.Index].P[2])/std::max(1.f,Knee[K]-Ankle[K]),0.f,1.f);
            P.Weight=T*T*(3.f-2.f*T);
        }
    }
};

// Visual contact with the simulation's own foot plane. A sole can stay
// still for the supporting portion of a step. Release on a turn, jump,
// skipped sample, or in any pose without a planted walking foot.
struct FootContact
{
    using U32=KoopLive::U32;
    using Point=KoopLive::Position;
    struct Support { U32 Index=0; float X=0,Y=0; bool Held=false; };
    Support Feet[2];
    Point Last{};
    float Yaw=0,Phase=0,Clock=0;
    bool Tracking=false;

    template<class Read,class Move>
    void Apply(const ShoeBindings& Shoes,const KoopLive::Actor& A,U32 Row,float Fraction,float Fade,
        float Width,float Time,Read At,Move Offset)
    {
        const float Scale=Width*A.Scale;
        if (Row>=20 || Fade>0 || !(Scale>=.3f && Scale<=3.f) || A.Pitch!=0 || A.Roll!=0 ||
            Shoes.Points.empty()) { Tracking=false; return; }
        const bool Walking=Row<16;
        float Advance=float(Row)+Fraction-Phase;
        if (Advance< -8.f) Advance+=16.f;
        const float DX=A.At.X-Last.X,DY=A.At.Y-Last.Y;
        const float Angle=A.Yaw*.01745329252f,C=std::cos(Angle),S=std::sin(Angle);
        const bool Follow=Tracking && Walking && Time>=Clock && Time-Clock<.32f &&
            Advance>=0 && Advance<4.f && DX*DX+DY*DY<1600.f &&
            std::abs(A.At.Z-Last.Z)<16.f && std::abs(std::remainder(A.Yaw-Yaw,360.f))<18.f;
        float Low[2]={1000.f,1000.f};
        U32 Closest[2]{};
        for (const auto& P:Shoes.Points) if (P.Sole)
        {
            const float Z=At(P.Index).Z;
            if (Z<Low[P.Side]) { Low[P.Side]=Z; Closest[P.Side]=P.Index; }
        }
        Point Shift[2]{};
        for (U32 K=0;K<2;++K)
        {
            auto& Lock=Feet[K];
            const float Floor=Low[K];
            if (Floor>3.5f || Floor< -6.f) { Lock.Held=false; continue; }
            const float Blend=std::clamp((3.5f-Floor)/2.5f,0.f,1.f);
            auto& Change=Shift[K];
            Change.Z=std::clamp(-Floor,-1.f,4.6f)*Blend;
            if (Follow && Lock.Held)
            {
                const Point V=At(Lock.Index);
                const float X=(Lock.X-A.At.X)/Scale,Y=(Lock.Y-A.At.Y)/Scale;
                const float H=X*C+Y*S-V.X,L=Y*C-X*S-V.Y;
                // A descending toe is not a planted heel. Avoid pinning
                // either in the air or stretching the ankle on fast steps.
                if (V.Z<Floor+2.f && std::abs(H)<10.f && std::abs(L)<6.f)
                {
                    Change.X=std::clamp(H,-6.f,6.f)*Blend;
                    Change.Y=std::clamp(L,-1.5f,1.5f)*Blend;
                }
            }
            const Point V=At(Closest[K]);
            const float X=(V.X+Change.X)*Scale,Y=(V.Y+Change.Y)*Scale;
            Lock={Closest[K],A.At.X+X*C-Y*S,A.At.Y+Y*C+X*S,Walking && (Floor<1.f || (Follow && Lock.Held))};
        }
        for (const auto& P:Shoes.Points) Offset(P.Index,Shift[P.Side],P.Weight);
        Last=A.At;
        Phase=float(Row)+Fraction;
        Clock=Time;
        Yaw=A.Yaw;
        Tracking=Walking;
    }
};
}
