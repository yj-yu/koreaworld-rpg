#pragma once

#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <vector>

// Each connected paint island gets one metric frame in the editor. Keep
// both original UV sets, normals, indices and vertex colours untouched.
// The sign of U records whether a long member runs along U or along V.
// These are estimates of grain direction, not a survey of timber species.
namespace KoopSurveyGrain
{
using Index=std::uint32_t;

struct UV
{
    float U=0.f,V=0.f;
};

struct Table
{
    std::vector<UV> Chart;
    Index Islands=0,Rotated=0;

    template<class ReaderType>
    bool Fit(const ReaderType& Reader)
    {
        constexpr Index Unused=~Index(0);
        const Index Count=Reader.Vertices;
        if (Count<3 || Count>4000000 || !Reader.Indices || Reader.Indices%3 || !Chart.empty()) return false;
        std::vector<Index> Parent(Count),Size(Count,1);
        for (Index I=0;I<Count;++I) Parent[I]=I;
        auto Root=[&](Index I)
        {
            while (I!=Parent[I])
            {
                Parent[I]=Parent[Parent[I]];
                I=Parent[I];
            }
            return I;
        };
        auto Join=[&](Index A,Index B)
        {
            A=Root(A);
            B=Root(B);
            if (A==B) return;
            if (Size[A]<Size[B]) std::swap(A,B);
            Parent[B]=A;
            Size[A]+=Size[B];
        };
        for (Index I=0;I<Reader.Indices;I+=3)
        {
            const Index A=Reader.Index(I),B=Reader.Index(I+1),C=Reader.Index(I+2);
            if (A>=Count || B>=Count || C>=Count) return false;
            if (A==B || A==C || B==C) continue;
            Join(A,B);
            Join(A,C);
        }

        // A hard normal can split a painted edge even when both copies
        // have exactly the same position and UV. Share the paint frame
        // there without welding the actual geometry or smoothing normals.
        // Require a whole edge. Two boards can just touch at a corner.
        if (Reader.Indices<=12*Count)
        {
            auto Before=[&](Index I,Index J)
            {
                const auto A=Reader.At(I),B=Reader.At(J);
                for (int K=0;K<3;++K)
                    if (A.P[K]!=B.P[K]) return A.P[K]<B.P[K];
                if (A.UV[0]!=B.UV[0]) return A.UV[0]<B.UV[0];
                return A.UV[1]<B.UV[1];
            };
            std::vector<Index> Order(Count);
            for (Index I=0;I<Count;++I) Order[I]=I;
            std::sort(Order.begin(),Order.end(),Before);
            std::vector<Index> Copy(Count,Unused);
            for (Index I=1;I<Count;++I)
            {
                const Index A=Order[I-1],B=Order[I];
                if (Before(A,B)) continue;
                if (Copy[A]==Unused) Copy[A]=A;
                Copy[B]=Copy[A];
            }
            struct Edge
            {
                Index A,B,Vertex;
                bool operator<(const Edge& Other) const
                {
                    return A!=Other.A ? A<Other.A : B<Other.B;
                }
            };
            std::vector<Edge> Edges;
            for (Index I=0;I<Reader.Indices;I+=3)
            {
                const Index Tri[]={Reader.Index(I),Reader.Index(I+1),Reader.Index(I+2)};
                if (Tri[0]==Tri[1] || Tri[1]==Tri[2] || Tri[2]==Tri[0]) continue;
                for (int K=0;K<3;++K)
                {
                    const Index A=Copy[Tri[K]],B=Copy[Tri[(K+1)%3]];
                    if (A==Unused || B==Unused || A==B) continue;
                    Edges.push_back({std::min(A,B),std::max(A,B),Tri[K]});
                }
            }
            std::sort(Edges.begin(),Edges.end());
            for (std::size_t I=1;I<Edges.size();++I)
                if (!(Edges[I-1]<Edges[I])) Join(Edges[I-1].Vertex,Edges[I].Vertex);
        }

        struct Span
        {
            double Low[2]{},High[2]{},Metres[2]{},Area=0.;
            Index Seed=0;
            bool Turn=false;
        };
        std::vector<Span> Parts;
        std::fill(Size.begin(),Size.end(),Unused);
        for (Index I=0;I<Count;++I)
        {
            const Index R=Root(I);
            const auto V=Reader.At(I);
            if (Size[R]==Unused)
            {
                Size[R]=Index(Parts.size());
                auto& P=Parts.emplace_back();
                P.Seed=I;
                for (int K=0;K<2;++K) P.Low[K]=P.High[K]=V.UV[K];
            }
            auto& P=Parts[Size[R]];
            for (int K=0;K<2;++K)
            {
                P.Low[K]=std::min(P.Low[K],double(V.UV[K]));
                P.High[K]=std::max(P.High[K],double(V.UV[K]));
            }
        }
        // Integrate the lengths of both partial derivatives over the UV
        // triangle. Multiplication by its area cancels the determinant,
        // avoiding an unstable per-corner division on sliver triangles.
        for (Index I=0;I<Reader.Indices;I+=3)
        {
            const Index J=Reader.Index(I);
            auto& P=Parts[Size[Root(J)]];
            const auto A=Reader.At(J),B=Reader.At(Reader.Index(I+1)),C=Reader.At(Reader.Index(I+2));
            const double U=double(B.UV[0])-A.UV[0],V=double(B.UV[1])-A.UV[1];
            const double S=double(C.UV[0])-A.UV[0],T=double(C.UV[1])-A.UV[1];
            const double Area=std::abs(U*T-V*S);
            if (Area<1.e-12) continue;
            double Du=0.,Dv=0.;
            for (int K=0;K<3;++K)
            {
                const double X=double(B.P[K])-A.P[K],Y=double(C.P[K])-A.P[K];
                const double A0=X*T-Y*V,A1=Y*U-X*S;
                Du+=A0*A0;
                Dv+=A1*A1;
            }
            if (Du<=0. || Dv<=0.) continue;
            P.Area+=Area;
            P.Metres[0]+=.01*std::sqrt(Du);
            P.Metres[1]+=.01*std::sqrt(Dv);
        }
        for (auto& P:Parts)
        {
            if (P.Area<=0.) continue;
            double Extent[2]{};
            for (int K=0;K<2;++K)
            {
                P.Metres[K]/=P.Area;
                Extent[K]=P.Metres[K]*(P.High[K]-P.Low[K]);
            }
            if (!(std::min(Extent[0],Extent[1])>.0005 && std::max(Extent[0],Extent[1])<128.))
            {
                P.Area=0.;
                continue;
            }
            P.Turn=Extent[0]>Extent[1];
            ++Islands;
            if (P.Turn) ++Rotated;
        }
        Chart.resize(Count);
        for (Index I=0;I<Count;++I)
        {
            const auto& P=Parts[Size[Root(I)]];
            if (!P.Area) continue;
            const auto V=Reader.At(I);
            const double U=(V.UV[0]-P.Low[0])*P.Metres[0]+.25+.001*(P.Seed%389);
            const double W=(V.UV[1]-P.Low[1])*P.Metres[1]+.001*(P.Seed%977);
            Chart[I]={float(P.Turn ? -U : U),float(W)};
        }
        return true;
    }
};
}
