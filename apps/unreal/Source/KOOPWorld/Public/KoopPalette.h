#pragma once
#include "KoopOutfit.h"

// One colour and surface per KWO1 vertex. The mesh and its animation
// are unchanged. Older readers only need the original KWO1 file.
namespace KoopPalette
{
using KoopLive::Byte;
using KoopLive::U32;
using KoopOutfit::Read;
using Header=KoopOutfit::Header;
constexpr U32 MaximumBytes=sizeof(Header)+4u*(48000u+950000u);
enum class Surface : Byte { Base, Skin, Lips, Eyes, Hair, Brows, Metal, Fabric, Waterline, Count };
struct Sample { Byte Red,Green,Blue; Surface Kind; };
static_assert(sizeof(Sample)==4,"Unexpected palette padding");

class View
{
    const Byte* Pixels=nullptr;
    U32 Body=0,Head=0;
public:
    Sample At(bool Rigid,U32 I) const
    {
        if (I>=(Rigid?Head:Body)) return {};
        return Read<Sample>(Pixels+sizeof(Sample)*(I+(Rigid?Body:0)));
    }
    bool Open(const Byte* Data,std::size_t Size,const KoopOutfit::View& Mesh,U32 Session)
    {
        *this=View{};
        if (!Data || Size<sizeof(Header) || Size>MaximumBytes || !Session || !Mesh.Revision() ||
            !KoopLive::Setup(Data,Size,"KWP1")) return false;
        const Header H=Read<Header>(Data);
        if (H.Session!=Session || H.Revision!=Mesh.Revision() || H.Count!=sizeof(Sample) ||
            H.Body!=Mesh.Vertices(false) || H.Rigid!=Mesh.Vertices(true) ||
            H.BodyIndices!=Mesh.Indices(false) || H.RigidIndices!=Mesh.Indices(true) ||
            Size!=sizeof(Header)+sizeof(Sample)*(H.Body+H.Rigid)) return false;
        View Test;
        Test.Body=H.Body;
        Test.Head=H.Rigid;
        Test.Pixels=Data+sizeof(Header);
        for (U32 Group=0;Group<2;++Group)
        {
            const bool Rigid=Group==1;
            for (U32 I=0;I<Mesh.Vertices(Rigid);++I)
                if (Test.At(Rigid,I).Kind>=Surface::Count) return false;
            // A triangle cannot interpolate between skin and metal. A
            // corrupt file must never change how a valid mesh is read.
            for (U32 I=0;I<Mesh.Indices(Rigid);I+=3)
            {
                const auto Kind=Test.At(Rigid,Mesh.At(Rigid,I)).Kind;
                if (Kind!=Test.At(Rigid,Mesh.At(Rigid,I+1)).Kind ||
                    Kind!=Test.At(Rigid,Mesh.At(Rigid,I+2)).Kind) return false;
            }
        }
        *this=Test;
        return true;
    }
};
}
