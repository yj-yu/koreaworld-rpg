#pragma once
#include "KoopGateRelief.h"
#include <map>
#include <utility>

// Bridge and fin strips in station_jamsil.py share two triangles
// per panel. Pair by indices, then recover the actual long edges.
namespace KoopJamsilSteel
{
using KoopGate::Add;
using KoopGate::Cross;
using KoopGate::Delta;
using KoopGate::Dot;
using KoopGate::Id;
using KoopGate::Length;
using KoopGate::Normal;
using KoopGate::Point;
using KoopGate::Position;
using KoopGate::Unit;
using Source=KoopGeometry::View;
using Vec=KoopGate::Vec;
using Section=std::array<Vec,4>;
using Edge=std::pair<Vec,Vec>;

inline Vec At(const Source& Input,Id I){return Position(Input.At(I));}
inline Vec Mix(Vec A,Vec B,double T){return Add(A,Delta(B,A),T);}
inline double Gap(Vec A,Vec B){return Length(Delta(B,A));}

struct Panel
{
    Id First=0,Second=0;
    std::array<Id,4> Corner{};
    bool Read(const Source& Input,Id A,Id B)
    {
        First=A;Second=B;
        const auto Has=[&](Id Start,Id Index)
        {
            for (Id J=0;J<3;++J) if (Input.Index(Start+J)==Index) return true;
            return false;
        };
        Id U=0,V=0;
        for (Id J=0;J<3;++J)
        {
            if (!Has(B,Input.Index(A+J)))
            {
                for (Id K=0;K<3;++K) Corner[K]=Input.Index(A+(J+2+K)%3);
                ++U;
            }
            if (!Has(A,Input.Index(B+J))) {Corner[3]=Input.Index(B+J);++V;}
        }
        if (U!=1 || V!=1) return false;
        const auto Side=[&](Id K){return Gap(At(Input,Corner[K]),At(Input,Corner[(K+1)%4]));};
        if (Side(0)+Side(2)<Side(1)+Side(3)) std::rotate(Corner.begin(),Corner.begin()+1,Corner.end());
        return true;
    }
};

inline bool PanelsAbove(const Source& Input,double Floor,std::vector<Panel>& Panels)
{
    const auto Z=[&](Id I){return At(Input,Input.Index(I))[2];};
    Id CountAbove=0;
    std::vector<Id> Seen(Input.Vertices,Input.Indices);
    for (Id I=0;I<Input.Indices;I+=3)
    {
        if (std::min({Z(I),Z(I+1),Z(I+2)})<Floor) continue;
        ++CountAbove;
        Id Partner=Input.Indices,Count=0;
        for (Id J=0;J<3;++J)
        {
            Id& Used=Seen[Input.Index(I+J)];
            if (Used!=Input.Indices)
            {
                if (Partner!=Input.Indices && Partner!=Used) return false;
                Partner=Used;
                ++Count;
            }
            else Used=I;
        }
        if (!Count) continue;
        if (Count!=2) return false;
        Panel F;
        if (!F.Read(Input,Partner,I)) return false;
        Panels.push_back(F);
    }
    return !Panels.empty() && CountAbove==Panels.size()*2;
}
}
