#pragma once

#include "KoopCrowd.h"

// Optional recordings chosen by the original people driver. KGW1 is a
// single immutable set per session. Decode once at the renderer boundary.
namespace KoopCrowd
{
struct WalkTable
{
    static constexpr U32 Budget=6u*1024*1024;
    static constexpr U32 Rows=KoopLayers::WalkClips*16;
    std::vector<Pose> Poses;

    bool Open(const Collection& Bodies,const Byte* Data,std::size_t Size)
    {
        Poses.clear();
        if (!Data || Size<16 || Size>Budget || !Bodies.Session ||
            !KoopLive::Setup(Data,Size,"KGW1")) return false;
        U32 H[4];
        std::memcpy(H,Data,sizeof(H));
        if (H[1]!=Bodies.Session || !H[2] || H[2]>32 || H[2]!=Bodies.Rigs.size() ||
            H[3]!=KoopLayers::WalkClips || Size!=16+H[2]*(36+Rows*20*24)) return false;
        std::vector<Pose> Next(H[2]*Rows);
        std::size_t At=16;
        for (U32 I=0;I<H[2];++I)
        {
            const Rig& R=Bodies.Rigs[I];
            if (std::memcmp(Data+At,R.Name,32)) return false;
            U32 Default;
            std::memcpy(&Default,Data+At+32,4);
            if (!Default || Default>KoopLayers::WalkClips) return false;
            At+=36;
            Pose* Target=Next.data()+I*Rows;
            for (U32 J=0;J<Rows;++J)
                for (float& V:Target[J].V)
                {
                    std::int16_t Q;
                    std::memcpy(&Q,Data+At,2);
                    if (Q<=-8192 || Q>=8192) return false;
                    V=Q/2048.f;
                    At+=2;
                }
            // No mixed layouts even if two libraries use the same names.
            for (U32 J=0;J<16;++J)
                if (std::memcmp(Target[(Default-1)*16+J].V,R.Rows[J].V,sizeof(R.Rows[J].V))) return false;
        }
        Poses=std::move(Next);
        return true;
    }

    Pose Sample(const Rig& R,U32 Body,U32 Row,const Gait& G,const KoopLayers::Walk& W) const
    {
        if (Row>=16 || !W.Clip || W.Clip>KoopLayers::WalkClips || W.Previous>KoopLayers::WalkClips ||
            Body>=Poses.size()/Rows) return R.Sample(Row,G);
        const Pose* First=Poses.data()+Body*Rows;
        const auto Clip=[&](Pose& Dest,U32 Id)
        {
            const Pose* T=First+(Id-1)*16;
            Dest.Mix(T[Row],T[(Row+1)%16],G.Phase);
        };
        Pose Result;
        Clip(Result,W.Clip);
        if (W.Weight && W.Previous)
        {
            Pose Last;
            Clip(Last,W.Previous);
            Result.Mix(Result,Last,float(W.Weight)/65535.f);
        }
        // Mode transitions are separate from a change of walking style.
        // Keep the exact original prior stance and its blend weight.
        if (G.Weight>0 && G.From>=0 && G.From<48 && G.Next<48)
        {
            Pose Last;
            Last.Mix(R.Rows[U32(G.From)],R.Rows[G.Next],G.From-float(U32(G.From)));
            Result.Mix(Result,Last,G.Weight);
        }
        return Result;
    }
};
}
