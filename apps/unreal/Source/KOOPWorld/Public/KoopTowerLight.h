#pragma once

#include <cmath>

namespace KoopTowerLight
{
struct Tint
{
    float R{},G{},B{};
    bool Valid() const {return R>=0 && R<=1 && G>=0 && G<=1 && B>=0 && B<=1;}
};

struct UV
{
    float U,V,Radius,Exposure;
};

// Tower-local centimetres, North/East/Up. The axis is the same as
// CX,CZ in gen_hero_namsan_tower.py and the site's original wash.
// Fold the symmetric profile so no triangle spans a wrap discontinuity.
template<class Vertex>
inline UV Project(const Vertex& P)
{
    const float North=P.P[0]+30.f,East=P.P[1]-200.f;
    const float R=std::hypot(North,East);
    const float Angle=R>.01f ? std::atan2(std::abs(East),North) : 0.f;
    const float Facing=R>.01f ? (P.N[0]*North+P.N[1]*East)/R : 0.f;
    // The unlit foundation descends 20 m below the origin.
    const float Height=P.P[2]>0.f ? P.P[2]/25600.f : 0.f;
    return {(1.5f+12.f*Angle/3.14159265f)/16.f,Height,R*.01f,Facing};
}
}
