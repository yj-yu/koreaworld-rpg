#pragma once

#include <cmath>

namespace KoopPortrait
{
// Unit normals are in the fitted body's local space. Keep the axis chosen
// by FVector::FindBestAxisVectors in the neutral pose. Repeating the choice
// on every pose can abruptly turn the weave on a moving sleeve or knee.
// The signed reciprocal records which of X and Z supplied the tangent.
struct ClothBasis
{
    double X,Y,Z,Scale;
    static ClothBasis Neutral(double X,double Y,double Z)
    {
        const bool AlongX=std::abs(Z)>std::abs(X) && std::abs(Z)>std::abs(Y);
        const double D=AlongX ? X : Z;
        // Some garments flip almost 180 degrees from rest while walking.
        // Tilt the reference 22.5 degrees along the rest tangent, away
        // from that singularity. Carrying it back to rest gives exactly
        // the initial axis. No extra data or work per animation frame.
        constexpr double C=0.9238795325112867,S=0.3826834323650898;
        const double Length=std::sqrt(1.-D*D);
        const double B=S/Length,A=C-D*B;
        return {A*X+(AlongX?B:0.),A*Y,A*Z+(AlongX?0.:B),(AlongX?1.:-1.)/(C*Length-S*D)};
    }

    // Rotate the guide tangent through the shortest arc from the guide
    // normal to the new one. There is no integration from the last
    // frame, so a pause, seek or jump between poses gives the same result.
    // An antipodal pair has no unique shortest arc. Let UE choose there.
    template<class Vector> bool Carry(const Vector& N,Vector& Out) const
    {
        const double Denominator=1.+X*N.X+Y*N.Y+Z*N.Z;
        if (Scale==0. || !(Denominator>1.e-6)) return false;
        const double S=std::abs(Scale);
        const double D=(Scale>0. ? X : Z)*S;
        const double A=(Scale>0. ? S : 0.)-D*X;
        const double B=-D*Y;
        const double C=(Scale>0. ? 0. : S)-D*Z;
        const double W=(A*N.X+B*N.Y+C*N.Z)/Denominator;
        Out.X=A-W*(X+N.X);
        Out.Y=B-W*(Y+N.Y);
        Out.Z=C-W*(Z+N.Z);
        return true;
    }
};
}
