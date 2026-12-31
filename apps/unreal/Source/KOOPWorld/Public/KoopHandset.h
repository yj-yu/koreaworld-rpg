#pragma once
#include "KoopOutfit.h"
#include <utility>
#include <vector>

// One immutable prop for this local session. There are no image or file references.
namespace KoopSocial
{
using KoopLive::Byte;
using KoopLive::U32;
using KoopLive::Position;
using KoopOutfit::Read;
struct HandsetPose
{
    Position Centre;
    float X,Y,Z,W;
    bool Valid() const
    {
        const float Norm=X*X+Y*Y+Z*Z+W*W;
        return KoopOutfit::Within(Centre,300.f) && std::abs(Norm-1.f)<.001f;
    }
    // Apply the same shoulder rotation and body scale as Expression::Skin
    // to the attachment point. The shared phone keeps its physical size.
    HandsetPose OnCrowd(float Waist,float HeadZ,float Bend,float Width,float Scale) const
    {
        const float C=std::cos(Bend),S=std::sin(Bend);
        const float Forward=Centre.X+HeadZ,Up=Centre.Z-Waist;
        const float A=std::cos(Bend*.5f),B=-std::sin(Bend*.5f);
        return {{(C*Forward-S*Up-HeadZ)*Width*Scale,Centre.Y*Width*Scale,
            (Waist+S*Forward+C*Up)*Scale},A*X+B*Z,A*Y+B*W,A*Z-B*X,A*W-B*Y};
    }
};
struct HandsetVertex
{
    Position Point,Normal;
    Byte R,G,B,Roughness;
};
static_assert(sizeof(HandsetVertex)==28 && sizeof(HandsetPose)==28,"Invalid handset packing");
// A single canopy covers both walkers. Share the cloth settings
// between the street rig and the fitted hand, even during a fold.
struct CanopyStyle
{
    float Span=1;
    Byte R=255,G=255,B=255,Reserved=0;
    bool Valid() const { return Span>=.14f && Span<=1.2f && !Reserved; }
    void Tint(Byte& Red,Byte& Green,Byte& Blue) const
    {
        // The top is white and the underside has 80% of that light.
        // The handle, shaft and ribs retain their own materials.
        if (Red!=Green || Green!=Blue || (Red!=255 && Red!=204)) return;
        const unsigned Light=Red;
        Red=Byte((Light*R+127)/255);
        Green=Byte((Light*G+127)/255);
        Blue=Byte((Light*B+127)/255);
    }
};
static_assert(sizeof(CanopyStyle)==8,"Unexpected canopy packing");
enum class PropKind { Phone, Flyer, Skewer, Umbrella, Cup, Iced, Briefcase, Handbag, Tote, Plum };
struct Handset
{
    static constexpr U32 Budget=16+2048*sizeof(HandsetVertex)+8192*2;
    std::vector<HandsetVertex> Points;
    std::vector<std::uint16_t> Indices;

    bool Open(const Byte* Data,std::size_t Size,U32 Session,PropKind Kind=PropKind::Phone)
    {
        *this=Handset{};
        const bool Rain=Kind==PropKind::Umbrella;
        const char* Code=Kind==PropKind::Briefcase?"KBC1":Kind==PropKind::Handbag?"KBH1":
            Kind==PropKind::Tote?"KBT1":Kind==PropKind::Plum?"KBP1":Kind==PropKind::Iced?"KIC1":Kind==PropKind::Cup?"KCP1":
            Rain?"KUM1":Kind==PropKind::Skewer?"KSK1":Kind==PropKind::Flyer?"KFL1":"KHP1";
        const float Limit=Kind==PropKind::Tote?70.f:
            (Kind==PropKind::Briefcase || Kind==PropKind::Handbag || Kind==PropKind::Plum)?35.f:
            Rain?66.f:Kind==PropKind::Iced?14.f:Kind==PropKind::Skewer?17.f:Kind==PropKind::Flyer?14.f:12.f;
        if (!Data || !Session || Size<16 || Size>Budget || !KoopLive::Setup(Data,Size,Code) ||
            Read<U32>(Data+4)!=Session) return false;
        const U32 N=Read<U32>(Data+8),M=Read<U32>(Data+12);
        if (N<3 || N>2048 || !M || M>(Rain?8346u:8192u) || M%3 || Size!=16+N*sizeof(HandsetVertex)+2*M) return false;
        Handset Out;
        Out.Points.reserve(N);
        Out.Indices.reserve(M);
        Data+=16;
        for (U32 I=0;I<N;++I,Data+=sizeof(HandsetVertex))
        {
            const auto V=Read<HandsetVertex>(Data);
            if (!KoopOutfit::Within(V.Point,Limit) || !KoopOutfit::Within(V.Normal,1.001f) ||
                KoopLive::Dot(V.Normal,V.Normal)>1.01f) return false;
            Out.Points.push_back(V);
        }
        for (U32 I=0;I<M;++I,Data+=2)
        {
            const auto J=Read<std::uint16_t>(Data);
            if (J>=N) return false;
            Out.Indices.push_back(J);
        }
        *this=std::move(Out);
        return true;
    }
};
}
