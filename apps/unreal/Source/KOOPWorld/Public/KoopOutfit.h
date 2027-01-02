#pragma once

#include "KoopFrame.h"

// Local fitted geometry. No UObject references, model names or executable
// data. Never retain a View longer than the immutable bytes it describes.
namespace KoopOutfit
{
using KoopLive::Position;
using KoopLive::U32;
using KoopLive::Byte;
constexpr U32 Poses = 48;
constexpr U32 MaximumBytes = 96u*1024u*1024u;
struct Header
{
    char Tag[4];
    U32 Session, Revision, Body, BodyIndices, Rigid, RigidIndices, Count;
};
struct Vertex { Position Point, Normal; };
struct Dye { Byte Red, Green, Blue, Roughness; };
struct Basis { Position X, Y, Z, Origin; };
static_assert(sizeof(Header)==32 && sizeof(Vertex)==24 && sizeof(Dye)==4 && sizeof(Basis)==48,
    "Unexpected outfit padding");
template<typename Value> inline Value Read(const Byte* P)
{
    Value V;
    std::memcpy(&V,P,sizeof(V));
    return V;
}
inline bool Within(const Position& P, float Limit)
{
    return std::abs(P.X)<=Limit && std::abs(P.Y)<=Limit && std::abs(P.Z)<=Limit;
}
inline bool Usable(const Vertex& V)
{
    // Isolated and degenerate source vertices can have zero normals.
    return Within(V.Point,500.f) && Within(V.Normal,1.001f) && KoopLive::Dot(V.Normal,V.Normal)<=1.01f;
}
inline bool Usable(const Basis& B)
{
    if (!Within(B.Origin,500.f) || !Within(B.X,4.f) || !Within(B.Y,4.f) || !Within(B.Z,4.f)) return false;
    const Position Cross{B.Y.Y*B.Z.Z-B.Y.Z*B.Z.Y,B.Y.Z*B.Z.X-B.Y.X*B.Z.Z,B.Y.X*B.Z.Y-B.Y.Y*B.Z.X};
    return KoopLive::Dot(B.X,Cross)>.01f;
}

class View
{
    friend class PoseWindow;
    Header H{};
    const Byte *Tint=nullptr,*Index=nullptr,*Head=nullptr,*Animation=nullptr;
    const Byte* Clip(U32 Row) const
    {
        return Animation+Row*(sizeof(Basis)+H.Body*sizeof(Vertex));
    }
    // The caller has checked all byte counts. Both encodings own the
    // same immutable indices, colours and rigid head before the poses.
    bool BindSurface(const Byte* Data,const Header& Info)
    {
        H=Info;
        Tint=Data+sizeof(Header);
        Index=Tint+(Info.Body+Info.Rigid)*sizeof(Dye);
        Head=Index+(Info.BodyIndices+Info.RigidIndices)*sizeof(U32);
        for (U32 I=0;I<Info.BodyIndices;++I) if (At(false,I)>=Info.Body) return false;
        for (U32 I=0;I<Info.RigidIndices;++I) if (At(true,I)>=Info.Rigid) return false;
        for (U32 I=0;I<Info.Rigid;++I) if (!Usable(Point(true,0,I))) return false;
        return true;
    }
public:
    U32 Revision() const { return H.Revision; }
    U32 Vertices(bool Face) const { return Face ? H.Rigid : H.Body; }
    U32 Indices(bool Face) const { return Face ? H.RigidIndices : H.BodyIndices; }
    Dye Colour(bool Face,U32 I) const
    {
        return I<Vertices(Face) ? Read<Dye>(Tint+sizeof(Dye)*(I+(Face?H.Body:0))) : Dye{};
    }
    U32 At(bool Face,U32 I) const
    {
        if (I>=Indices(Face)) return 0;
        return Read<U32>(Index+sizeof(U32)*(I+(Face?H.BodyIndices:0)));
    }
    Basis Transform(U32 Row) const
    {
        return Animation && Row<H.Count ? Read<Basis>(Clip(Row)) : Basis{};
    }
    Vertex Point(bool Face,U32 Row,U32 I) const
    {
        if ((!Face && !Animation) || Row>=H.Count || I>=Vertices(Face)) return {};
        return Read<Vertex>((Face?Head:Clip(Row)+sizeof(Basis))+sizeof(Vertex)*I);
    }
    bool Open(const Byte* Data,std::size_t Size,U32 Session,U32 Revision)
    {
        *this = View{};
        if (Size<sizeof(Header) || Size>MaximumBytes || !Session || !Revision ||
            !KoopLive::Setup(Data,Size,"KWO1")) return false;
        const auto Info=Read<Header>(Data);
        if (Info.Session!=Session || Info.Revision!=Revision ||
            !Info.Body || Info.Body>48000 || Info.Rigid>950000 || Info.Count!=Poses ||
            !Info.BodyIndices || Info.BodyIndices%3 || Info.RigidIndices%3 ||
            bool(Info.Rigid)!=bool(Info.RigidIndices)) return false;
        const std::uint64_t Required=sizeof(Header)+sizeof(Dye)*(Info.Body+Info.Rigid)+
            sizeof(U32)*(std::uint64_t(Info.BodyIndices)+Info.RigidIndices)+sizeof(Vertex)*Info.Rigid+
            Poses*(sizeof(Basis)+sizeof(Vertex)*std::uint64_t(Info.Body));
        if (Required!=Size) return false;
        View V;
        if (!V.BindSurface(Data,Info)) return false;
        V.Animation=V.Head+Info.Rigid*sizeof(Vertex);
        for (U32 R=0;R<Poses;++R)
        {
            if (!Usable(V.Transform(R))) return false;
            for (U32 I=0;I<Info.Body;++I) if (!Usable(V.Point(false,R,I))) return false;
        }
        *this=V;
        return true;
    }
};

inline U32 Pose(const KoopLive::Frame& F)
{
    // Both generated gait names and player gait names end in a row.
    // Use the original walk and run phase. Breathe during a held idle.
    U32 Row=0;
    if (!KoopLive::ModelName(F.Model)) return 16;
    const char* Last=std::strrchr(F.Model,'_');
    if (!Last || !Last[1]) return 16;
    ++Last;
    for (;*Last;++Last)
    {
        if (*Last<'0' || *Last>'9' || Row>4) return 16;
        Row=10*Row+U32(*Last-'0');
    }
    if (Row>=Poses) return 16;
    return Row>=16 && Row<32 ? 16+(F.Simulation/9)%16 : Row;
}
}
