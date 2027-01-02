#pragma once

#include "../KOOPWorld/Public/KoopMesh.h"
#include "KwtReader.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

// gen_gwanghwamun_gate.py and gen_hanyang_gates.py. These refinements
// live in cooked meshes only. All positions and distances are in cm.
namespace KoopGate
{
using Id=std::uint32_t;
using Point=KoopGeometry::Vertex;
using Vec=std::array<double,3>;

inline Vec Position(const Point& V) {return {V.P[0],V.P[1],V.P[2]};}
inline Vec Normal(const Point& V) {return {V.N[0],V.N[1],V.N[2]};}
inline Vec Delta(Vec A,Vec B) {return {A[0]-B[0],A[1]-B[1],A[2]-B[2]};}
inline Vec Add(Vec A,Vec B,double Weight=1.)
{
    for (int I=0;I<3;++I) A[I]+=B[I]*Weight;
    return A;
}
inline double Dot(Vec A,Vec B) {return A[0]*B[0]+A[1]*B[1]+A[2]*B[2];}
inline Vec Cross(Vec A,Vec B)
{
    return {A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]};
}
inline double Length(Vec A) {return std::sqrt(Dot(A,A));}
inline Vec Unit(Vec A) {return Add({},A,1./std::max(1.e-12,Length(A)));}
inline double Ease(double Low,double High,double Value)
{
    const double X=std::clamp((Value-Low)/(High-Low),0.,1.);
    return X*X*(3.-2.*X);
}

class Surface
{
    std::vector<Point> Points;
    std::vector<Id> Corners;
protected:
    Id Place(const Point& V)
    {
        Points.push_back(V);
        return Vertices++;
    }
    void Face(Id A,Id B,Id C)
    {
        Corners.push_back(A);
        Corners.push_back(B);
        Corners.push_back(C);
        Indices+=3;
    }
public:
    Id Vertices=0,Indices=0;
    const Point& At(Id I) const {return Points[I];}
    Id Index(Id I) const {return Corners[I];}
};


// Recover the oriented, pitched sign from the four UV corners. In the
// south gate the top of the text points to the LEFT of the texture.
class Tablet : public Surface
{
    static constexpr int Left=3,Top=259,Height=162;
    static constexpr int Palace=506,South=328,East=162;
    int Width=0;
    Point Origin{};
    Vec Pigment[2]{};
    Vec Across{},Down{},Out{};
    double Span=0.,Drop=0.;

    bool Read(const KoopGeometry::View& Input)
    {
        if (Input.Vertices!=4 || Input.Indices!=6) return false;
        Point Quad[4]{};
        unsigned Seen=0,Mask[4]{};
        for (Id I=0;I<4;++I)
        {
            const Point V=Input.At(I);
            const double X=1024.*V.UV[0]-Left,Y=1024.*V.UV[1]-Top;
            if ((X!=0 && X!=Palace && X!=South && X!=East) || (Y!=0 && Y!=Height) ||
                V.Tags[0]!=0 || V.Tags[1]!=0) return false;
            for (float Channel:V.Colour) if (Channel!=1.f) return false;
            if (X!=0)
            {
                if (Width && Width!=int(X)) return false;
                Width=int(X);
            }
            const unsigned Slot=(X>0 ? 1u : 0u)+(Y>0 ? 2u : 0u);
            Mask[I]=1u<<Slot;
            Seen|=Mask[I];
            Quad[Slot]=V;
        }
        if (Seen!=15) return false;
        Origin=Quad[0];
        Across=Delta(Position(Quad[1]),Position(Origin));
        Down=Delta(Position(Quad[2]),Position(Origin));
        Span=Length(Across);
        Drop=Length(Down);
        const Vec Diagonal=Delta(Position(Quad[3]),Position(Origin));
        if (Span<.7*Width || Span>1.5*Width || Drop<.7*Height || Drop>1.5*Height ||
            std::abs(Dot(Across,Down))>.001*Span*Drop ||
            Length(Delta(Add(Across,Down),Diagonal))>.02) return false;
        Out=Unit(Cross(Across,Down));
        for (const auto& V:Quad) if (Length(Delta(Normal(V),Out))>.01) return false;

        unsigned First=0;
        for (Id I=0;I<6;I+=3)
        {
            const Id A=Input.Index(I),B=Input.Index(I+1),C=Input.Index(I+2);
            const Vec P=Position(Input.At(A));
            if (Dot(Cross(Delta(Position(Input.At(C)),P),Delta(Position(Input.At(B)),P)),Out)<.99*Span*Drop)
                return false;
            const unsigned FaceMask=Mask[A]|Mask[B]|Mask[C];
            if (!I) First=FaceMask;
            else if ((First&FaceMask)!=9 && (First&FaceMask)!=6) return false;
        }
        return true;
    }

    // Subpixel coverage of the original brushwork, including the softened
    // edges of the two resized paintings. Treat the gilded rim separately
    // from the ink on the light ground. Never redraw a character.
    struct Lift
    {
        float Depth=0,Ink=0,Rim=0;
        Id Vertex=~Id(0);
    };
    bool Relief(const KoopTexture::View& Day,std::vector<Lift>& Grid)
    {
        if (!Day.Pixels || Day.Mode || Day.WrapS || Day.WrapT ||
            Day.Width!=1024 || Day.Height!=1024) return false;
        const int Margin=Width==South ? 23 : Width==East ? 12 : 14;
        std::vector<float> Paint(Width*Height);
        int Paper=0,Marked=0,Matching=0,Count[2]{};
        for (int Y=0;Y<Height;++Y) for (int X=0;X<Width;++X)
        {
            const auto* B=Day.Pixels+4*(1024*(Top+Y)+Left+X);
            if (B[3]!=255) return false;
            const double R=B[2],G=B[1],Blue=B[0];
            const int Edge=std::min({X,Y,Width-1-X,Height-1-Y});
            // Register the complete inner pinstripe on all four sides.
            // Different plaques share the same atlas origin and height.
            const int Stripe=Width==South ? 20 : Width==East ? 10 : 13;
            if (Edge==Stripe)
            {
                if (Width==Palace ? !(R>60 && R<100 && G<58 && Blue<56) :
                    !(R<34 && G<34 && Blue>12 && Blue<55)) return false;
            }
            const bool Rim=Edge<Margin;
            const double Tone=(R+2.*G+Blue)*.25;
            const double Amount=Rim ? Ease(78.,220.,R)*Ease(10.,64.,R-Blue) :
                Width==East ? 1.-Ease(45.,208.,Tone) : Ease(56.,Width==South ? 222. : 168.,Tone);
            Paint[Y*Width+X]=float(Amount);
            if (!Rim)
            {
                ++Paper;
                // Estimate the flat pigments from the real sheet. Avoid
                // baking the painted drop shadow into moving reflections.
                const int Layer=Amount>.94 ? 1 : 0;
                if (Layer || (Width==East ? Tone>198. : Tone<42.))
                {
                    Pigment[Layer]=Add(Pigment[Layer],{R,G,Blue});
                    ++Count[Layer];
                }
                if (Amount>.5) ++Marked;
                if (Width==East ? (Tone>178. && R>Blue+20.) : Tone<54.) ++Matching;
            }
        }
        // An atlas repack, a new plain board or inverted lighting must
        // not be interpreted as relief. Keep the already baked original.
        if (Marked<Paper/14 || Marked>Paper/2 || Matching<Paper/2) return false;

        for (int I=0;I<2;++I)
        {
            if (Count[I]<Paper/35) return false;
            for (double& C:Pigment[I])
            {
                const double Value=C/(255.*Count[I]);
                C=Value<=.04045 ? Value/12.92 : std::pow((Value+.055)/1.055,2.4);
            }
        }

        // Smooth the raster steps of the brush, never neighbouring trim
        // or the tiny rosettes. The pressure profile below restores the edge.
        for (int Step:{1,Width})
        {
            const auto Raw=Paint;
            for (int Y=Margin+2;Y<Height-Margin-2;++Y) for (int X=Margin+2;X<Width-Margin-2;++X)
            {
                const int I=Y*Width+X;
                Paint[I]=(6*Raw[I]+4*(Raw[I-Step]+Raw[I+Step])+Raw[I-2*Step]+Raw[I+2*Step])/16.f;
            }
        }

        // Cubic B-spline at integer and half-texel intervals. Derive the
        // bevel from a continuous stroke before computing its normal.
        constexpr int Weights[2][4]={{1,23,23,1},{0,8,32,8}};
        const double Crest=Width==Palace ? 1.46 : Width==South ? 1.08 : 1.21;
        Grid.resize((2*Width+1)*(2*Height+1));
        for (int Y=0;Y<=2*Height;++Y) for (int X=0;X<=2*Width;++X)
        {
            double Sum=0.;
            for (int J=0;J<4;++J)
            {
                const int Row=std::clamp(Y/2+J-2,0,Height-1);
                for (int I=0;I<4;++I)
                {
                    const int Col=std::clamp(X/2+I-2,0,Width-1);
                    Sum+=Weights[Y%2][J]*Weights[X%2][I]*double(Paint[Row*Width+Col]);
                }
            }
            const double Edge=.5*std::min({X,Y,2*Width-X,2*Height-Y});
            const double Frame=1.-Ease(Margin-2.4,Margin+.2,Edge);
            const double Blur=.162-.117*Frame;
            const double Ink=Ease(Blur,1.-Blur,Sum/(48.*48.));
            const double Lip=Ease(0.,1.5,Edge);
            Lift& L=Grid[Y*(2*Width+1)+X];
            L.Depth=float(Lip*(Frame*(.73+.34*Ink)+(1.-Frame)*Crest*Ink));
            L.Rim=float(Frame);
            L.Ink=float(Ink);
        }
        return true;
    }

public:
    bool Form(const KoopGeometry::View& Input,const KoopTexture::View& Day)
    {
        *this=Tablet{};
        std::vector<Lift> Grid;
        if (!Read(Input) || !Relief(Day,Grid)) return false;
        const int Right=Width*2,Bottom=Height*2;
        auto AtGrid=[&](int X,int Y)->Lift& {return Grid[Y*(Right+1)+X];};
        const Vec U=Unit(Across),V=Unit(Down);
        auto Vertex=[&](int X,int Y)
        {
            Lift& L=AtGrid(X,Y);
            if (L.Vertex!=~Id(0)) return L.Vertex;
            const int X0=std::max(0,X-1),X1=std::min(Right,X+1);
            const int Y0=std::max(0,Y-1),Y1=std::min(Bottom,Y+1);
            const double S=(AtGrid(X1,Y).Depth-AtGrid(X0,Y).Depth)*Right/(Span*(X1-X0));
            const double T=(AtGrid(X,Y1).Depth-AtGrid(X,Y0).Depth)*Bottom/(Drop*(Y1-Y0));
            const Vec N=Unit(Add(Add(Out,U,-S),V,-T));
            const Vec P=Add(Add(Add(Position(Origin),Across,double(X)/Right),Down,double(Y)/Bottom),Out,L.Depth);
            Point Result=Origin;
            for (int I=0;I<3;++I)
            {
                Result.P[I]=float(P[I]);
                Result.N[I]=float(N[I]);
                Result.Colour[I]=float(Pigment[0][I]*(1.-L.Ink)+Pigment[1][I]*L.Ink);
            }
            Result.UV[0]=float((Left+.5*X)/1024.);
            Result.UV[1]=float((Top+.5*Y)/1024.);
            Result.Tags[0]=L.Ink;
            Result.Tags[1]=L.Rim+(Width==Palace ? 2.f : 0.f);
            L.Vertex=Place(Result);
            return L.Vertex;
        };

        // A fan over a flat patch keeps every boundary sample shared
        // with the adjacent bevel. No T junctions and no hidden backing.
        constexpr int Tile=12;
        for (int Y=0;Y<Bottom;Y+=Tile) for (int X=0;X<Right;X+=Tile)
        {
            const int R=std::min(X+Tile,Right),B=std::min(Y+Tile,Bottom);
            bool Flat=R-X>=4 && B-Y>=4;
            const auto& Corner=AtGrid(X,Y);
            for (int J=Y;Flat && J<=B;++J) for (int I=X;I<=R;++I)
            {
                const auto& L=AtGrid(I,J);
                if (L.Depth!=Corner.Depth || L.Rim!=Corner.Rim || L.Ink!=Corner.Ink) {Flat=false;break;}
            }
            if (Flat)
            {
                const Id Middle=Vertex((R+X)/2,(B+Y)/2);
                for (int I=X;I<R;++I)
                {
                    const Id A=Vertex(I,Y),E=Vertex(I+1,Y),C=Vertex(I,B),D=Vertex(I+1,B);
                    Face(Middle,E,A);
                    Face(Middle,C,D);
                }
                for (int J=Y;J<B;++J)
                {
                    const Id A=Vertex(X,J),E=Vertex(R,J),C=Vertex(X,J+1),D=Vertex(R,J+1);
                    Face(Middle,A,C);
                    Face(Middle,D,E);
                }
                continue;
            }
            for (int J=Y;J<B;++J) for (int I=X;I<R;++I)
            {
                const Id A=Vertex(I,J),D=Vertex(I+1,J+1),C=Vertex(I,J+1),E=Vertex(I+1,J);
                if (std::abs(AtGrid(I,J).Depth-AtGrid(I+1,J+1).Depth) <
                    std::abs(AtGrid(I+1,J).Depth-AtGrid(I,J+1).Depth))
                {
                    Face(A,C,D);
                    Face(A,D,E);
                }
                else
                {
                    Face(A,C,E);
                    Face(E,C,D);
                }
            }
        }
        return true;
    }
};
}
