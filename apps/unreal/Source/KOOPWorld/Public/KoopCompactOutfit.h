#pragma once

#include "KoopOutfit.h"
#include <vector>

// A KWC1 preserves the entire KWO1 prefix except for its magic. These
// temporary structures restore the 48 original rows off the game thread.
// The steady-state reader, vertex count and animation cost stay the same.
namespace KoopOutfit
{
class Compact
{
    friend class PoseWindow;
    struct Bind
    {
        Position Point,Normal;
        Byte Joint[4],Weight[4];
    };
    struct Matrix { float V[12]; };
    static_assert(sizeof(Bind)==32 && sizeof(Matrix)==48,"Unexpected rig packing");
    std::vector<Bind> Rest;
    std::vector<Matrix> Matrices;
    Basis Head[Poses]{};
    U32 Joints=0,Prefix=0,Length=0;

    static Vertex Place(const Bind& V,const Matrix* Row)
    {
        // Match person.place's double precision accumulation, then round
        // the metre position to Float32 before changing axes and units.
        const double X=V.Point.X,Y=V.Point.Y,Z=V.Point.Z;
        const double A=V.Normal.X,B=V.Normal.Y,C=V.Normal.Z;
        double P[3]{},N[3]{};
        for (int K=0;K<4;++K)
        {
            if (!V.Weight[K]) continue;
            const double W=V.Weight[K]/255.;
            const auto* M=Row[V.Joint[K]].V;
            for (int I=0;I<3;++I,M+=4)
            {
                P[I]+=W*(M[0]*X+M[1]*Y+M[2]*Z+M[3]);
                N[I]+=W*(M[0]*A+M[1]*B+M[2]*C);
            }
        }
        const double L2=N[0]*N[0]+N[1]*N[1]+N[2]*N[2];
        const double S=L2>0 ? 1./std::sqrt(L2) : 1.;
        return {{-float(P[2])*100.f,float(P[0])*100.f,float(P[1])*100.f},
                {-float(N[2]*S),float(N[0]*S),float(N[1]*S)}};
    }

public:
    U32 Expanded() const {return Length;}
    std::size_t Scratch() const {return Rest.capacity()*sizeof(Bind)+Matrices.capacity()*sizeof(Matrix)+sizeof(Head);}
    // Validate expansion before reserving the one buffer that the
    // ordinary KWO1 reader would have used. A tiny file cannot request a
    // full wardrobe, even if its counts are corrupt.
    static U32 Capacity(const Header& H,std::size_t Size,U32 Session,U32 Revision)
    {
        if (!Session || !Revision || std::memcmp(H.Tag,"KWC1",4) ||
            H.Session!=Session || H.Revision!=Revision || !H.Body || H.Body>48000 ||
            H.Rigid>950000 || H.Count!=Poses || !H.BodyIndices || H.BodyIndices%3 ||
            H.RigidIndices%3 || bool(H.Rigid)!=bool(H.RigidIndices)) return 0;
        const std::uint64_t At=sizeof(Header)+sizeof(Dye)*(H.Body+H.Rigid)+
            sizeof(U32)*(std::uint64_t(H.BodyIndices)+H.RigidIndices)+sizeof(Vertex)*H.Rigid;
        const auto Full=At+Poses*(sizeof(Basis)+sizeof(Vertex)*std::uint64_t(H.Body));
        const auto Minimum=At+4+H.Body*sizeof(Bind)+Poses*(sizeof(Basis)+sizeof(Matrix));
        if (Minimum>Size || Full>MaximumBytes || Full<=Size || Full+Size-At>MaximumBytes) return 0;
        return U32(Full);
    }
    bool Open(const Byte* Data,std::size_t Size,U32 Session,U32 Revision)
    {
        Length=0;
        if (!Session || !Revision || Size<sizeof(Header) || Size>MaximumBytes ||
            !KoopLive::Setup(Data,Size,"KWC1")) return false;
        const auto H=Read<Header>(Data);
        const U32 Full=Capacity(H,Size,Session,Revision);
        if (!Full) return false;
        const auto At=Full-Poses*(sizeof(Basis)+sizeof(Vertex)*H.Body);
        Joints=Read<U32>(Data+At);
        if (!Joints || Joints>256 ||
            Size!=At+4+H.Body*sizeof(Bind)+Poses*(sizeof(Basis)+Joints*sizeof(Matrix))) return false;
        Prefix=U32(At);
        Rest.resize(H.Body);
        std::memcpy(Rest.data(),Data+Prefix+4,Rest.size()*sizeof(Bind));
        for (const auto& V:Rest)
        {
            if (!Within(V.Point,5.f) || !Within(V.Normal,2.f)) return false;
            U32 Sum=0;
            for (int K=0;K<4;++K)
            {
                if (V.Joint[K]>=Joints) return false;
                Sum+=V.Weight[K];
            }
            if (Sum!=255) return false;
        }
        Matrices.resize(Joints*Poses);
        std::size_t Cursor=Prefix+4+Rest.size()*sizeof(Bind);
        for (U32 I=0;I<Poses;++I)
        {
            Head[I]=Read<Basis>(Data+Cursor);
            if (!Usable(Head[I])) return false;
            Cursor+=sizeof(Basis);
            std::memcpy(Matrices.data()+I*Joints,Data+Cursor,Joints*sizeof(Matrix));
            Cursor+=Joints*sizeof(Matrix);
        }
        for (const auto& M:Matrices)
            for (float V:M.V) if (!(std::abs(V)<=8.f)) return false;
        Length=Full;
        return true;
    }

    // Resize the input array once. Only the small bind data and joint
    // matrices survive reallocation. View::Open checks the resulting
    // complete KWO1, including every index, position and normal.
    bool Expand(Byte* Data,std::size_t Size) const
    {
        if (!Length || Size!=Length || !KoopLive::Setup(Data,Size,"KWC1")) return false;
        std::size_t At=Prefix;
        for (U32 I=0;I<Poses;++I)
        {
            std::memcpy(Data+At,&Head[I],sizeof(Basis));
            At+=sizeof(Basis);
            const auto* Row=Matrices.data()+I*Joints;
            for (const auto& B:Rest)
            {
                const auto V=Place(B,Row);
                std::memcpy(Data+At,&V,sizeof(Vertex));
                At+=sizeof(Vertex);
            }
        }
        if (At!=Length) return false;
        std::memcpy(Data,"KWO1",4);
        return true;
    }
};
}
