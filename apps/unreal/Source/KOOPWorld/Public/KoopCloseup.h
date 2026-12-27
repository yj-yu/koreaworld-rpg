#pragma once

#include "KoopFaces.h"
#include "KoopExpression.h"

// Reuse the web's stride and transition clock. KWO1 has sixteen idle
// samples. A citizen's four idle samples cover that same complete cycle.
namespace KoopCrowd
{
struct Step
{
    U32 A=0,B=0;
    float Alpha=0;
};
inline Step FittedStep(U32 Row,float Phase)
{
    const bool Idle=Row>=16 && Row<20;
    const U32 Base=Idle ? 16u : (Row>=32 ? 32u : 0u);
    const float Value=float(Row-Base)+(Phase<1 ? Phase : 1.f);
    const float T=Idle ? 4*Value : Value;
    const U32 I=U32(T);
    return {Base+I%16,Base+(I+1)%16,T-float(I)};
}

struct Closeup
{
    Step Current,Previous;
    float Weight=0,Yaw=0,Pitch=0,Frown=0,Jaw=0;
    KoopExpression::Weights Curves{};
    const KoopSocial::Gesture* Action=nullptr;

    bool Set(U32 Row,const Gait& G,const Face& F,U32 Id,const KoopSocial::Gesture* Cue=nullptr)
    {
        const auto Fits=[](U32 R){ return R<20 || (R>=32 && R<48); };
        if (!Fits(Row) || (G.Weight>0 && !Fits(U32(G.From)))) return false;
        Current=FittedStep(Row,G.Phase);
        Weight=G.Weight;
        if (Weight>0) Previous=FittedStep(U32(G.From),G.From-float(U32(G.From)));
        // Match the blink and glance on either side of a detail change.
        // Map to the fitted portrait's curved upper and lower eyelid arcs.
        const Expression E(F,Id,Cue);
        Action=Cue;
        Curves=E.Curves;
        Frown=E.Frown;
        Jaw=E.Jaw;
        Yaw=-F.Yaw;
        // The fitted head rotates at the neck. Keep the gentle nod
        // from the crowd pose when the portrait takes its place.
        Pitch=-1.25f*E.Bend;
        return true;
    }
};
}
