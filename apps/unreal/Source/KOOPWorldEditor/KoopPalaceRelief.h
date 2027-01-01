#pragma once
#include "KoopPalaceFrame.h"
#include "KoopTabletLods.h"

// Replace just the front of the original pitched wooden board. Reuse the
// gate tablet's adaptive cuts so the gold bevels carry the triangle budget.
namespace KoopPalace
{
class Relief : public KoopGate::Surface
{
    using Id=KoopGate::Id;
    using Vec=KoopGate::Vec;
    using Point=KoopGate::Point;
    static constexpr Id Empty=~Id(0);
    Id Old[2]{},Corner[4]={Empty,Empty,Empty,Empty};
    Point FaceOrigin{};
    Vec Right{},Down{},Out{};

    bool Register(const KoopGeometry::View& Wood)
    {
        using namespace KoopGate;
        unsigned Count=0,Previous=0;
        for (Id T=0;T<Wood.Indices;T+=3)
        {
            unsigned Slots=0;
            Id At[3]{};
            for (Id K=0;K<3;++K)
            {
                const auto V=Wood.At(Wood.Index(T+K));
                const Board P(V);
                if (std::abs(P.Z-.055f)>=.004f || std::abs(std::abs(P.X)-1.53f)>.008f ||
                    std::abs(std::abs(P.Y)-.57f)>.008f || V.N[0]>-.98f) break;
                At[K]=(P.X>0.f ? 1u : 0u)+(P.Y<0.f ? 2u : 0u);
                Slots|=1u<<At[K];
            }
            if (Slots!=7 && Slots!=11 && Slots!=13 && Slots!=14) continue;
            if (Count>=2 || (Count==1 && (Slots&Previous)!=9 && (Slots&Previous)!=6)) return false;
            Previous=Slots;
            for (Id K=0;K<3;++K)
            {
                auto& Key=Corner[At[K]];
                const Id Vertex=Wood.Index(T+K);
                if (Key!=Empty && Key!=Vertex) return false;
                Key=Vertex;
            }
            Old[Count++]=T;
        }
        if (Count!=2) return false;
        FaceOrigin=Wood.At(Corner[0]);
        const Vec A=Position(FaceOrigin);
        Right=Delta(Position(Wood.At(Corner[1])),A);
        Down=Delta(Position(Wood.At(Corner[2])),A);
        Out=Unit(Cross(Right,Down));
        const Vec Error=Delta(Position(Wood.At(Corner[3])),Add(Add(A,Right),Down));
        return Length(Error)<.01 && Dot(Out,Normal(FaceOrigin))>.999;
    }

    class Letters : public KoopGate::Tablet
    {
        // Both axes have a pitch of about 3.7 mm. Use the independently
        // measured front corners rather than stretching the virtual canvas.
        static constexpr int W=864,H=304,Stride=W+1;
        static double Read(const KoopTexture::View& Map,const Board& P)
        {
            const double X=(.5+P.X/3.64)*1024.-.5,Y=(.5+P.Y/1.01)*256.-.5;
            if (X<0 || X>=1023 || Y<0 || Y>=255) return 0.;
            const int I=int(X),J=int(Y);
            const double Fx=X-I,Fy=Y-J;
            const auto* A=Map.Pixels+4*(J*1024+I)+3;
            const auto* B=A+4096;
            return ((1.-Fy)*((1.-Fx)*A[0]+Fx*A[4])+Fy*((1.-Fx)*B[0]+Fx*B[4]))/255.;
        }

    public:
        bool Sample(const KoopPalace::Relief& Base,const KoopTexture::View& Map)
        {
            using namespace KoopGate;
            if (!Map.Pixels || Map.Mode!=1 || Map.Width!=1024 || Map.Height!=256 ||
                Map.WrapS!=1 || Map.WrapT!=1) return false;
            const Vec A=Position(Base.FaceOrigin);
            const Vec AxisU=Unit(Base.Right),AxisV=Unit(Base.Down);
            const double DU=Length(Base.Right)/W,DV=Length(Base.Down)/H;
            const int Total=(H+1)*Stride;
            std::vector<float> Ink(Total),Depth(Total);
            int Seen[3]{};
            auto PositionAt=[&](int I,int J)
            {
                return Add(Add(A,Base.Right,double(I)/W),Base.Down,double(J)/H);
            };
            for (int Y=0;Y<=H;++Y) for (int X=0;X<=W;++X)
            {
                Point P{};
                const Vec Centre=PositionAt(X,Y);
                for (int I=0;I<3;++I) P.P[I]=float(Centre[I]);
                const float Value=float(Read(Map,Board(P)));
                Ink[Y*Stride+X]=Value;
                if (Value>0.f && (X<3 || X>W-3 || Y<3 || Y>H-3)) return false;
                if (Value>.5f) ++Seen[3*X/Stride];
            }
            for (const int N:Seen) if (N<200 || N>Total/6) return false;

            // Filter coverage before lifting the edge. Narrow strokes retain
            // their centre. A broad stroke meets the black lacquer at a bevel.
            for (int Y=1;Y<H;++Y) for (int X=1;X<W;++X)
            {
                const int K=Y*Stride+X;
                double Soft=0.;
                for (int J=-1;J<=1;++J)
                {
                    const int R=K+J*Stride;
                    Soft+=(J ? 1. : 2.)*(Ink[R-1]+2.*Ink[R]+Ink[R+1]);
                }
                Soft/=16.;
                Depth[K]=float(1.12*Ease(.06,.95,.75*Ink[K]+.25*Soft)+.24*Soft);
            }
            for (int Y=0;Y<=H;++Y) for (int X=0;X<=W;++X)
            {
                const int K=Y*Stride+X;
                // Sample both sides for a smooth shoulder. The outer vertices
                // meet the frame on the original front plane.
                const double Dx=X>0 && X<W ? (Depth[K+1]-Depth[K-1])/(2.*DU) : 0.;
                const double Dy=Y>0 && Y<H ? (Depth[K+Stride]-Depth[K-Stride])/(2.*DV) : 0.;
                const Vec N=Unit(Add(Add(Base.Out,AxisU,-Dx),AxisV,-Dy));
                const Vec Pos=Add(PositionAt(X,Y),Base.Out,Depth[K]);
                Point P=Base.FaceOrigin;
                for (int I=0;I<3;++I) {P.P[I]=float(Pos[I]); P.N[I]=float(N[I]);}
                P.UV[0]=float(X)/2048.f;
                P.UV[1]=float(Y)/2048.f;
                P.Tags[0]=Ink[K];
                P.Tags[1]=3.f;
                Place(P);
            }
            return true;
        }
    };

public:
    bool Form(const KoopGeometry::View& Wood,const KoopTexture::View& Map)
    {
        *this=Relief{};
        if (!Register(Wood)) return false;
        Letters Sheet;
        KoopGate::StreetTablet Cut;
        if (!Sheet.Sample(*this,Map) || !Cut.Form(Sheet)) return false;
        std::vector<Id> Remap(Wood.Vertices,Empty);
        for (Id T=0;T<Wood.Indices;T+=3)
        {
            if (T==Old[0] || T==Old[1]) continue;
            Id V[3];
            for (int K=0;K<3;++K)
            {
                const auto I=Wood.Index(T+K);
                if (Remap[I]==Empty) Remap[I]=Place(Wood.At(I));
                V[K]=Remap[I];
            }
            Face(V[0],V[1],V[2]);
        }
        const Id Start=Vertices;
        for (Id I=0;I<Cut.Vertices;++I) Place(Cut.At(I));
        for (Id T=0;T<Cut.Indices;T+=3)
            Face(Start+Cut.Index(T),Start+Cut.Index(T+1),Start+Cut.Index(T+2));
        return true;
    }
};
}
