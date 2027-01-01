#pragma once

#include "KoopGateRelief.h"

// Subdivide a recognised face of an existing gate in its paint chart.
// Keep every other face, including its UVs, winding and vertex colour.
namespace KoopGate
{
class Panels : public Surface
{
protected:
    struct Quad
    {
        Id FaceAt=0;
        Point P[4]{};

        bool Read(const KoopGeometry::View& Source,Id Start)
        {
            // A quad can start on either of its diagonals.
            if (Start+6>Source.Indices) return false;
            for (Id I=0;I<3;++I)
            {
                const Id A=Source.Index(Start+I),B=Source.Index(Start+(I+1)%3),D=Source.Index(Start+(I+2)%3);
                for (Id J=0;J<3;++J)
                {
                    if (Source.Index(Start+3+J)!=B || Source.Index(Start+3+(J+2)%3)!=D) continue;
                    const Id C=Source.Index(Start+3+(J+1)%3);
                    if (A==C || C==B || C==D || A==B || A==D || B==D) return false;
                    FaceAt=Start;
                    P[0]=Source.At(A);
                    P[1]=Source.At(B);
                    P[2]=Source.At(C);
                    P[3]=Source.At(D);
                    return true;
                }
            }
            return false;
        }
    };
    static Vec Mix(Vec A,Vec B,double X) {return Add(A,Delta(B,A),X);}
    static double Blend(double A,double B,double X) {return A+(B-A)*X;}
    static bool Near(double A,double B) {return std::abs(A-B)<.12;}

    void Retain(const KoopGeometry::View& Source,const std::vector<unsigned char>& Taken)
    {
        std::vector<Id> Remap(Source.Vertices,Source.Vertices);
        for (Id I=0;I<Source.Indices;I+=3)
        {
            if (Taken[I/3]) continue;
            Id Corners[3]{};
            for (int J=0;J<3;++J)
            {
                const Id Original=Source.Index(I+J);
                if (Remap[Original]==Source.Vertices) Remap[Original]=Place(Source.At(Original));
                Corners[J]=Remap[Original];
            }
            Face(Corners[0],Corners[1],Corners[2]);
        }
    }

    static Point AtPoint(Point P,Vec PositionCm,double X,double Y,double S,double T)
    {
        for (int K=0;K<3;++K) P.P[K]=float(PositionCm[K]);
        P.UV[0]=float(X);
        P.UV[1]=float(Y);
        P.Tags[0]=float(S);
        P.Tags[1]=float(T);
        return P;
    }

    // Shared grid for painted timber, the eaves and the barrel tiles.
    // One tip vertex closes a strip that converges on a ridge. Duplicate
    // UVs at paint seams have identical positions.
    bool Grid(int W,int H,std::vector<Point>& Source,bool Positive,bool Tip=false,bool Inlay=false)
    {
        if (W<2 || H<2 || Source.size()!=std::size_t(W*H) ||
            Vertices+W*H>1200000 || Indices+6*(W-1)*(H-1)>6000000) return false;
        auto Cell=[&](int I,int J){return Position(Source[J*W+I]);};
        const Id First=Vertices;
        for (int J=0;J<H;++J) for (int I=0;I<W;++I)
        {
            const bool Apex=Tip && J==H-1;
            if (Apex && I>0) break;
            const int X=Apex ? W/2 : I;
            const int Y=Apex ? J-1 : J;
            const bool Closed=!Apex && (I==0 || I==W-1) && Cell(0,Y)==Cell(W-1,Y);
            const Vec U=Closed ? Delta(Cell(1,Y),Cell(W-2,Y)) :
                Delta(Cell(std::min(W-1,X+1),Y),Cell(std::max(0,X-1),Y));
            const Vec V=Delta(Cell(X,std::min(H-1,J+1)),Cell(X,std::max(0,J-1)));
            const Vec N=Unit(Positive ? Cross(U,V) : Cross(V,U));
            if (Dot(N,N)<.99) return false;
            Point P=Source[J*W+X];
            for (int K=0;K<3;++K) P.N[K]=float(N[K]);
            Place(P);
        }
        // Clipping a shoulder at a hip can turn just its last sliver
        // vertical. Split the normal there so the plaster and the tile
        // keep their own highlight. Never invert the source winding.
        auto Triangle=[&](Id A,Id B,Id C)
        {
            const Vec P=Position(At(A));
            const Vec N=Unit(Cross(Delta(Position(At(C)),P),Delta(Position(At(B)),P)));
            if (Dot(N,N)<.99) return false;
            const Vec Guide=Unit(Add(Add(Normal(At(A)),Normal(At(B))),Normal(At(C))));
            if (Dot(N,Guide)<.62)
            {
                if (Vertices+3>1200000) return false;
                const Id Base=Vertices;
                for (Id IndexValue:{A,B,C})
                {
                    auto V=At(IndexValue);
                    for (int K=0;K<3;++K) V.N[K]=float(N[K]);
                    Place(V);
                }
                Face(Base,Base+1,Base+2);
            }
            else Face(A,B,C);
            return true;
        };
        for (int J=1;J<H;++J) for (int I=0;I<W-1;++I)
        {
            const Id A=First+(J-1)*W+I,B=A+1;
            const bool Apex=Tip && J==H-1;
            const Id C=Apex ? First+J*W : A+W;
            // Follow the closer ledge across the cell. Always cutting
            // the same diagonal erases half of a crossing grille.
            if (Inlay && !Apex &&
                std::abs(At(A).Tags[1]-At(C+1).Tags[1])<std::abs(At(B).Tags[1]-At(C).Tags[1]))
            {
                if (!(Positive ? Triangle(A,C,C+1) : Triangle(A,C+1,C))) return false;
                if (!(Positive ? Triangle(A,C+1,B) : Triangle(A,B,C+1))) return false;
                continue;
            }
            if (!(Positive ? Triangle(A,C,B) : Triangle(A,B,C))) return false;
            if (Apex) continue;
            if (!(Positive ? Triangle(B,C,C+1) : Triangle(B,C+1,C))) return false;
        }
        return true;
    }
};
}
