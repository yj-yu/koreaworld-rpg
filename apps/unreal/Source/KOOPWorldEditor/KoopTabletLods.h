#pragma once
#include "KoopGateRelief.h"

// Recover the tablet's regular half-texel chart once during the bake.
// Keep the real pigment and light-facing normals at every retained point.
namespace KoopGate
{
class StreetTablet : public Surface
{
    struct Block {int First,Width,Height; bool Down;};
    struct Sample
    {
        Point P{};
        Id Key=~Id(0);
        double Depth=0.;
    };
    static constexpr Id Empty=~Id(0),Found=Empty-1;
    int W=0,H=0;
    std::vector<Sample> Chart;
    std::vector<Block> Leaves;

    bool Read(const Tablet& Full)
    {
        if (!Full.Vertices) return false;
        auto X=[](const Point& P){return int(P.UV[0]*2048.f);};
        auto Y=[](const Point& P){return int(P.UV[1]*2048.f);};
        int L=2048,T=2048,R=0,B=0;
        for (Id I=0;I<Full.Vertices;++I)
        {
            const Point& P=Full.At(I);
            L=std::min(L,X(P)); T=std::min(T,Y(P));
            R=std::max(R,X(P)); B=std::max(B,Y(P));
        }
        if (L>=R || T>=B || (R-L)%4 || (B-T)%4 || R-L>1024 || B-T>512) return false;
        W=R-L+1;
        H=B-T+1;
        Chart.resize(W*H);
        for (Id I=0;I<Full.Vertices;++I)
        {
            const Point& P=Full.At(I);
            auto& At=Chart[(Y(P)-T)*W+X(P)-L];
            At.P=P;
            At.Key=Found;
        }
        const Vec Origin=Position(Chart.front().P);
        const Vec Out=Unit(Cross(Delta(Position(Chart[W-1].P),Origin),
                                 Delta(Position(Chart[W*(H-1)].P),Origin)));

        // The full mesh has already omitted the inside of flat fans.
        // Interpolate only between equal pigments along the same line.
        for (int V=0;V<H;++V)
        {
            int J=W*V;
            const int End=J+W-1;
            if (Chart[J].Key!=Found || Chart[End].Key!=Found) return false;
            while (J<End)
            {
                int K=J+1;
                while (Chart[K].Key!=Found) ++K;
                if (K>J+1)
                {
                    const auto& A=Chart[J].P;
                    const auto& D=Chart[K].P;
                    const Vec Across=Delta(Position(D),Position(A));
                    if (A.Tags[0]!=D.Tags[0] || A.Tags[1]!=D.Tags[1]) return false;
                    for (int I=J+1;I<K;++I)
                    {
                        Point& P=Chart[I].P;
                        P=A;
                        const Vec Pos=Add(Position(A),Across,double(I-J)/(K-J));
                        for (int C=0;C<3;++C) {P.P[C]=float(Pos[C]); P.N[C]=float(Out[C]);}
                        P.UV[0]=float(L+I%W)/2048.f;
                    }
                }
                J=K;
            }
        }
        for (auto& At:Chart)
        {
            At.Key=Empty;
            At.Depth=Dot(Delta(Position(At.P),Origin),Out);
        }
        return true;
    }

    bool Fits(int First,int Width,int Height,bool Down) const
    {
        const int X=Width,Y=W*Height;
        const Sample *A=&Chart[First],*B=&Chart[First+X],*C=&Chart[First+Y],*D=&Chart[First+Y+X];
        if (Down) {std::swap(A,B);std::swap(C,D);}
        for (int J=0;J<=Height;++J) for (int I=0;I<=Width;++I)
        {
            const auto& P=Chart[First+J*W+I];
            const double U=double(Down ? Width-I : I)/Width,V=double(J)/Height;
            const bool Top=U+V<=1.;
            const auto& L=Top ? *A : *D;
            const double M=Top ? U : 1.-V,N=Top ? V : 1.-U;
            const double K=1.-M-N;
            auto Error=[&](double V,double Centre,double Right,double Bottom)
            {
                return std::abs(V-(K*Centre+M*Right+N*Bottom));
            };
            // Bound the deviation in cm, brush coverage and normal
            // components separately. Gold has a much sharper highlight.
            if (Error(P.Depth,L.Depth,B->Depth,C->Depth)>.058) return false;
            for (int T=0;T<2;++T)
                if (Error(P.P.Tags[T],L.P.Tags[T],B->P.Tags[T],C->P.Tags[T])>.044) return false;
            for (int T=0;T<3;++T)
                if (Error(P.P.N[T],L.P.N[T],B->P.N[T],C->P.N[T])>.165) return false;
        }
        return true;
    }

    Id Vertex(int I)
    {
        auto& At=Chart[I];
        if (At.Key==Empty) At.Key=Place(At.P);
        return At.Key;
    }

    // Test the two axes separately. A cross-section through the gilt
    // frame can be very sharp while the long edge is almost straight.
    double Bend(int A,int Step,int Span,int Across,int Rows) const
    {
        double High=0.;
        for (int J=0;J<=Rows;++J,A+=Across)
        {
            const auto& L=Chart[A];
            const auto& R=Chart[A+Span*Step];
            for (int I=1;I<Span;++I)
            {
                const auto& M=Chart[A+I*Step];
                const double T=double(I)/Span;
                auto Miss=[&](double X,double Y,double C){return std::abs(C-X-(Y-X)*T);};
                High=std::max({High,Miss(L.Depth,R.Depth,M.Depth),
                    Miss(L.P.Tags[0],R.P.Tags[0],M.P.Tags[0]),
                    Miss(L.P.Tags[1],R.P.Tags[1],M.P.Tags[1])});
            }
        }
        return High;
    }
    void Cut(int X,int Y,int Width,int Height)
    {
        if (X>=W-1 || Y>=H-1) return;
        bool SplitX=X+Width>=W,SplitY=Y+Height>=H;
        if (!SplitX && !SplitY)
        {
            const int A=Y*W+X,E=A+Width,C=A+Height*W,D=C+Width;
            const bool Down=std::abs(Chart[A].Depth-Chart[D].Depth) <
                            std::abs(Chart[E].Depth-Chart[C].Depth);
            const bool First=(Width==1 && Height==1) || Fits(A,Width,Height,Down);
            if (First || Fits(A,Width,Height,!Down))
            {
                Vertex(A); Vertex(C); Vertex(D); Vertex(E);
                Leaves.push_back({A,Width,Height,First ? Down : !Down});
                return;
            }
            const double DX=Bend(A,1,Width,W,Height);
            const double DY=Bend(A,W,Height,1,Width);
            SplitX=Width>1 && (Height==1 || 1.08*DX>=DY);
            SplitY=Height>1 && (Width==1 || 1.08*DY>=DX);
        }
        const int U=SplitX ? Width/2 : Width,V=SplitY ? Height/2 : Height;
        Cut(X,Y,U,V);
        if (SplitX) Cut(X+U,Y,U,V);
        if (SplitY) Cut(X,Y+V,U,V);
        if (SplitX && SplitY) Cut(X+U,Y+V,U,V);
    }

    // Every leaf registered its four corners before triangulation. Walk
    // both legs of each triangle in order, sharing any finer edge cuts.
    static constexpr int Tile=16;
    void Join(Block Cell)
    {
        const int A=Cell.First,B=Cell.Width,C=Cell.Height*W;
        const int Start[]={A,A+C,A+B+C,A+B};
        const int Step[]={W,1,-W,-1};
        const int Lengths[]={Cell.Height,B,Cell.Height,B};
        for (int Half=0;Half<2;++Half)
        {
            const int First=2*Half+int(!Cell.Down);
            const int Other=(First+1)%4;
            const Id Tip=Chart[Start[(First+2)%4]].Key;
            Id Root=Chart[Start[First]].Key;
            for (int J=1;J<Lengths[First];++J)
            {
                const auto Key=Chart[Start[First]+J*Step[First]].Key;
                if (Key==Empty) continue;
                Face(Root,Key,Tip);
                Root=Key;
            }
            Id Last=Chart[Start[Other]].Key;
            for (int J=1;J<=Lengths[Other];++J)
            {
                const auto Key=Chart[Start[Other]+J*Step[Other]].Key;
                if (Key==Empty) continue;
                Face(Root,Last,Key);
                Last=Key;
            }
        }
    }

public:
    // The material has returned to the source paint at a footprint of
    // 5.8 texels. Use the long axis at 4K for the final two triangles.
    float SourceSize() const {return float(W-1)/(2.f*3840.f*5.8f);}
    bool Form(const Tablet& Full)
    {
        *this=StreetTablet{};
        if (!Read(Full)) return false;
        for (int Y=0;Y<H-1;Y+=Tile) for (int X=0;X<W-1;X+=Tile) Cut(X,Y,Tile,Tile);
        for (const auto& BlockData:Leaves) Join(BlockData);
        // Release the scratch buffers before building any Unreal LOD.
        Chart=std::vector<Sample>();
        Leaves=std::vector<Block>();
        return true;
    }
};
}
