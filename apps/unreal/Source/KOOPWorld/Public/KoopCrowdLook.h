#pragma once
#include <cmath>

// KGC1 stores world-space skin matrices rather than a bind skeleton.
// A pivot is the point that both neighbouring matrices move together.
// Estimate it once across the 48 original poses. The axial joints have
// the same lateral coordinate as the KGF1 head.
namespace KoopCrowd
{
struct LookChain
{
    struct Pivot { float X=0,Y=0,Z=0; };
    Pivot Centres[3];
    bool Ready=false;

    template<class Poses>
    bool Read(const Poses& Rows,float HeadX,float HeadZ)
    {
        Ready=false;
        for (int J=3;J<=5;++J)
        {
            double YY=0,YZ=0,ZZ=0,YT=0,ZT=0,TT=0;
            for (const auto& P:Rows) for (int I=0;I<3;++I)
            {
                const auto* A=P.V+J*12+I*4;
                const auto* B=A-12;
                const double Y=A[1]-B[1],Z=A[2]-B[2],T=B[3]-A[3]+HeadX*(B[0]-A[0]);
                YY+=Y*Y; YZ+=Y*Z; ZZ+=Z*Z; YT+=Y*T; ZT+=Z*T; TT+=T*T;
            }
            const double D=YY*ZZ-YZ*YZ;
            if (!(D>.0001)) return false;
            const float Y=float((YT*ZZ-ZT*YZ)/D),Z=float((ZT*YY-YT*YZ)/D);
            if (!(Y>.4f && Y<2.5f && std::abs(Z)<.35f) || (J>3 && Y<=Centres[J-4].Y)) return false;
            // A stale or differently rigged pack can have an invertible
            // system without a common pivot. Preserve the legacy head turn.
            if (TT-YT*Y-ZT*Z>.001) return false;
            Centres[J-3]={HeadX,Y,Z};
        }
        Ready=std::abs(Centres[2].Z-HeadZ)<.015f;
        return Ready;
    }

    // people/poser.js state.look turns the chest, neck and head in world
    // space. Rotate in reverse hierarchy order about each sampled pivot.
    // Wrist props use these same matrices. No extra per-vertex operation.
    template<class Sample>
    bool Turn(Sample& P,float Yaw) const
    {
        if (!Ready || !(std::abs(Yaw)>=.01f && std::abs(Yaw)<=1.201f)) return false;
        // 3, 4, 5 are the exact chest, neck and head slots. Slots
        // 6 through 13 are their arm chains. Never change root or legs.
        for (int J=5;J>=3;--J)
        {
            const auto& Q=Centres[J-3];
            const float Weight=J==5 ? .5f : J==4 ? .37f : std::abs(Yaw)>.5f ? .18f : .05f;
            const float C=std::cos(Yaw*Weight),S=std::sin(Yaw*Weight);
            const auto* A=P.V+12*J;
            const float X=A[0]*Q.X+A[1]*Q.Y+A[2]*Q.Z+A[3];
            const float Z=A[8]*Q.X+A[9]*Q.Y+A[10]*Q.Z+A[11];
            for (int K=J;K<=(J==3 ? 13 : 5);++K)
            {
                auto* B=P.V+12*K;
                B[3]-=X; B[11]-=Z;
                for (int I=0;I<4;++I)
                {
                    const float T=B[I];
                    B[I]=T*C+B[I+8]*S;
                    B[I+8]=B[I+8]*C-T*S;
                }
                B[3]+=X; B[11]+=Z;
            }
        }
        return true;
    }
};
}
