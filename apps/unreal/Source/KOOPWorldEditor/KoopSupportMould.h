#pragma once

#include "../KOOPWorld/Public/KoopMesh.h"
#include <algorithm>
#include <cmath>
#include <vector>

// Cook a single close spectator group from the five actual seated street
// poses. Positions are already in Unreal centimetres. Do not store five
// additional citizens per instance, per game tick or in the web build.
namespace KoopSupportMould
{
using KoopGeometry::Vertex;
using KoopGeometry::View;
using U32=std::uint32_t;

// The existing posed citizens carry separate indexed islands for hands,
// trousers, hair and clothing. Use the whole connected jacket or sleeve,
// including its cuffs. One horizontal split would also dye skin in a lap.
struct Island
{
    U32 Parent;
    float Low,High;
    bool Jacket(float Sit,float Rise) const
    {
        return Low>Sit && Low<Sit+.32f*Rise && High>Sit+.46f*Rise && High<Sit+.85f*Rise;
    }
};

inline std::vector<Island> Fabrics(const View& Person)
{
    std::vector<Island> Pieces(Person.Vertices);
    for (U32 I=0;I<Person.Vertices;++I)
    {
        const float Z=Person.At(I).P[2];
        Pieces[I]={I,Z,Z};
    }
    const auto Root=[&](U32 I)
    {
        while (I!=Pieces[I].Parent)
        {
            Pieces[I].Parent=Pieces[Pieces[I].Parent].Parent;
            I=Pieces[I].Parent;
        }
        return I;
    };
    for (U32 I=0;I<Person.Indices;I+=3)
    {
        const auto P=Root(Person.Index(I));
        auto& A=Pieces[P];
        for (U32 J=1;J<3;++J)
        {
            auto& B=Pieces[Root(Person.Index(I+J))];
            B.Parent=P;
            A.Low=std::min(A.Low,B.Low);
            A.High=std::max(A.High,B.High);
        }
    }
    for (U32 I=0;I<Person.Vertices;++I) Pieces[I].Parent=Root(I);
    return Pieces;
}

struct Mesh
{
    U32 Vertices=0,Indices=0;
    std::vector<Vertex> Points;
    std::vector<U32> Faces;
    Vertex At(U32 I) const { return Points[I]; }
    U32 Index(U32 I) const { return Faces[I]; }

    bool Fit(const View& Far,const View& Person,U32 Place)
    {
        if (Far.Vertices!=120 || Place>=5 || Person.Vertices<64 || Person.Vertices>16384 ||
            !Person.Indices || Person.Indices>98304) return false;
        // Each original person consists of the two folded halves of a
        // shirt, then a head. Keep the centre line and the source dye.
        const auto Coat=Far.At(Place*24);
        const float Centre=Coat.P[1];
        if (std::abs(Centre)>150.f || (Place && Centre-Far.At((Place-1)*24).P[1]<42.f)) return false;
        float Hip=80.f,Top=0.f;
        for (U32 I=0;I<Person.Vertices;++I)
        {
            const auto V=Person.At(I);
            if (!(std::abs(V.P[0])<100.f && std::abs(V.P[1])<60.f && V.P[2]>-8.f && V.P[2]<180.f)) return false;
            Top=std::max(Top,V.P[2]);
            if (V.P[0]>-12.f && std::abs(V.P[1])<14.f && V.P[2]>32.f) Hip=std::min(Hip,V.P[2]);
        }
        if (!(Hip>=33.f && Hip<=52.f && Top-Hip>45.f)) return false;
        const auto Pieces=Fabrics(Person);
        for (U32 I=0;I<Person.Vertices;++I)
        {
            auto V=Person.At(I);
            const float Y=V.P[1],Z=V.P[2];
            // Eased clearance for elbows in a half-metre seat, leaving
            // the face, torso centre and spacing of the eyes untouched.
            const float T=std::max(std::abs(Y)-16.f,0.f)/8.f;
            const float Bend=std::tanh(T);
            if (T>0.f)
            {
                V.P[1]=std::copysign(16.f+8.f*Bend,Y);
                V.N[1]/=std::max(.06f,1.f-Bend*Bend);
            }
            V.P[1]+=Centre;
            // The source raises the cheering group 8 cm off the terrace.
            // Fit the hip to the 43 cm pan. Keep the shoe soles on the step.
            const float Lift=(43.f-Hip);
            V.P[2]=Z-8.f+Lift*std::clamp(Z/Hip,0.f,1.f);
            if (Z<Hip) V.N[2]*=Hip/43.f;
            const float Length=std::sqrt(V.N[0]*V.N[0]+V.N[1]*V.N[1]+V.N[2]*V.N[2]);
            if (Length>1.e-5f) for (auto& A:V.N) A/=Length;
            const float Shirt=Pieces[Pieces[I].Parent].Jacket(Hip,Top-Hip)?1.f:0.f;
            for (int K=0; K<3; ++K)
            {
                const float Value=V.Colour[K];
                const float Dye=Coat.Colour[K]*(.3f+.7f*std::sqrt(std::max(Value,0.f)));
                V.Colour[K]=Value+(Dye-Value)*Shirt*.70f;
            }
            V.Tags[0]=1.f;
            V.Tags[1]=Shirt;
            Points.push_back(V);
        }
        for (U32 I=0;I<Person.Indices;++I) Faces.push_back(Vertices+Person.Index(I));
        Vertices+=Person.Vertices;
        Indices+=Person.Indices;
        return true;
    }
};
}
