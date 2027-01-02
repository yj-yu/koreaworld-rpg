#pragma once

#include "KoopFrame.h"
#include "KoopPalette.h"

namespace KoopCrowd
{
// Optional phone grip displacements, decoded once in cm. This channel
// belongs exclusively to a rigid, opaque skin vertex on the named wrist.
struct FingerDelta
{
    using U32=KoopLive::U32;
    U32 Index=0;
    float D[3]{};

    bool Read(U32 I,const KoopGeometry::Vertex& V)
    {
        const U32 Joint=U32(V.UV[0])>>8;
        if ((Joint!=9 && Joint!=13) || V.UV[1]!=1 || V.Tags[0]!=-1.f-float(KoopPalette::Surface::Skin) ||
            !(V.Colour[3]>=.25f && V.Colour[3]<.5f)) return false;
        const U32 Bits=U32(V.Colour[3]*16777216.f);
        Index=I;
        D[0]=(int((Bits>>15)&127)-64)*.05f;
        D[1]=(int((Bits>>7)&255)-128)*.05f;
        D[2]=(int(Bits&127)-64)*.075f;
        return true;
    }
    void Apply(KoopGeometry::Vertex& V) const
    {
        for (int J=0;J<3;++J) V.P[J]+=D[J];
    }
};

// Sparse, bind-space movements in centimetres. The source head samples
// give a half lid and a closed lid. The upper and lower lids move through
// both samples linearly, while the eyeball recedes only on the second half.
struct FaceDelta
{
    using U32=KoopLive::U32;
    U32 Index=0;
    bool Eye=false;
    float Blink[3]{},Joy[3]{},Look=0;

    // See crowd-motion.mjs. This spare opaque channel is read once,
    // before KGF1 restores its original occlusion. Never use material alpha.
    bool Read(U32 I,const KoopGeometry::Vertex& V)
    {
        if (V.UV[0]!=5*257 || V.UV[1]!=1 || V.Tags[1]!=1 ||
            !(V.Colour[3]>=.5f && V.Colour[3]<.75f)) return false;
        using Surface=KoopPalette::Surface;
        const auto Matches=[&](Surface Kind){return V.Tags[0]==-1.f-float(Kind);};
        const U32 Bits=U32(V.Colour[3]*16777216.f);
        const auto Get=[&](int Shift,U32 Mask,int Offset,float Unit)
        {
            return (int((Bits>>Shift)&Mask)-Offset)*Unit;
        };
        Index=I;
        if (Matches(Surface::Eyes))
        {
            Eye=true;
            Blink[0]=Get(10,1023,0,.0005f);
            Look=Get(0,1023,0,.0005f);
        }
        else if (Matches(Surface::Brows))
        {
            Blink[0]=Get(16,63,32,.00625f);
            Blink[1]=Get(10,63,32,.01f);
            Blink[2]=Get(3,127,0,-.011f);
            Joy[2]=Get(0,7,0,-.026f);
        }
        else if (!Matches(Surface::Skin) && !Matches(Surface::Lips) && !Matches(Surface::Waterline))
            return false;
        else if (Bits&(1u<<21))
        {
            Blink[0]=Get(16,31,20,.0125f);
            Blink[2]=Get(9,127,96,.0125f);
            Joy[0]=Get(7,3,2,.025f);
            Joy[1]=Get(5,3,1,.025f);
            Joy[2]=Get(0,31,10,.016f);
        }
        else
        {
            for (int K=0;K<3;++K) Joy[K]=Get(14-K*7,127,64,.01f);
        }
        return true;
    }
    void Apply(KoopGeometry::Vertex& V,float Lid,float Sink,float Gaze,float Smile) const
    {
        const float Shut=Eye ? Sink : Lid;
        for (int J=0;J<3;++J) V.P[J]+=Blink[J]*Shut+Joy[J]*Smile;
        V.P[1]+=Look*Gaze;
    }
};
}
