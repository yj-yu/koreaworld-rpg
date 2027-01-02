#pragma once

#include "../KOOPWorld/Public/KoopMesh.h"
#include "KwtReader.h"
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

// Work only on the two original paper cells. A stone lantern window
// uses the same paint, so the two open frusta and their shared waist
// must agree as well. All measurements here are in KWM centimetres.
namespace KoopPaper
{
using KoopGeometry::Vertex;
using KoopGeometry::View;
using IndexType=std::uint32_t;
inline constexpr double Turn=6.283185307179586;
inline constexpr IndexType MaxLamps=1024;

struct Mesh
{
    std::vector<Vertex> Points;
    std::vector<IndexType> Corners;
    IndexType Vertices=0,Indices=0;
    Vertex At(IndexType I) const {return Points[I];}
    IndexType Index(IndexType I) const {return Corners[I];}
    void Complete()
    {
        Vertices=IndexType(Points.size());
        Indices=IndexType(Corners.size());
    }
};

struct Pose
{
    double X,Y,Z,C,S,Scale;
    // The first point of an original strip sets the paper seam.
    void Place(Vertex& P) const
    {
        const auto Rotate=[&](float* V,double K,double A,double B)
        {
            const double U=V[0],W=V[1];
            V[0]=float(A+K*(C*U-S*W));
            V[1]=float(B+K*(S*U+C*W));
        };
        Rotate(P.P,Scale,X,Y);
        P.P[2]=float(Z+Scale*P.P[2]);
        Rotate(P.N,1.,0.,0.);
    }
};

struct Pattern
{
    double Top,Foot,Up,Down;
    float U0,U1,V0,VM,V1;
    // The waist radius is the unit of length. Each distinct colour
    // needs one shared shape even if a string carries smaller lanterns.
    static constexpr double Radius=20.;
    std::vector<Pose> Instances;
};

// Average in linear colour, over the UVs of this mould alone. Reading
// the source glow makes a painter's new colours reach the ground too.
struct Colour { double R=0.,G=0.,B=0.; };
inline Colour Ink(const KoopTexture::View& Sheet,const Pattern& Shape)
{
    Colour Out;
    if (!Sheet.Pixels || Sheet.Mode!=0 || !Sheet.Width || !Sheet.Height ||
        !(Shape.U0>=0. && Shape.U1>Shape.U0 && Shape.U1<=1. &&
          Shape.V0>=0. && Shape.V1>Shape.V0 && Shape.V1<=1.)) return Out;
    auto Linear=[](std::uint8_t Byte)
    {
        const double X=double(Byte)/255.;
        return X<=.04045 ? X/12.92 : std::pow((X+.055)/1.055,2.4);
    };
    constexpr unsigned Side=24;
    for (unsigned I=0;I<Side;++I) for (unsigned J=0;J<Side;++J)
    {
        const unsigned X=unsigned(Sheet.Width*(Shape.U0+(Shape.U1-Shape.U0)*(I+.5)/Side));
        const unsigned Y=unsigned(Sheet.Height*(Shape.V0+(Shape.V1-Shape.V0)*(J+.5)/Side));
        if (X>=Sheet.Width || Y>=Sheet.Height) return {};
        const auto* Pixel=Sheet.Pixels+4*(Y*Sheet.Width+X);
        Out.R+=Linear(Pixel[2])/(Side*Side);
        Out.G+=Linear(Pixel[1])/(Side*Side);
        Out.B+=Linear(Pixel[0])/(Side*Side);
    }
    return Out;
}

inline bool Identify(const View& V,IndexType T,Pattern (&Styles)[2])
{
    if (T>=V.Indices || V.Indices-T<60) return false;
    const auto A=V.Index(T);
    if (A>=V.Vertices || V.Vertices-A<24) return false;
    const Vertex First=V.At(A);
    const int Cell=First.UV[0]>.25f ? 1 : 0;
    if (std::abs(First.UV[0]-Cell*.25f-.012f)>.001f || std::abs(First.UV[1]-.512f)>.001f) return false;
    // Reject the whole candidate on any change to a side or seam.
    constexpr IndexType Quad[]={0,6,1,6,7,1};
    for (IndexType J=0;J<60;++J)
        if (V.Index(T+J)!=A+12*(J/30)+(J/6)%5+Quad[J%6]) return false;
    const auto Waist=V.At(A+6),Bottom=V.At(A+18);
    double X=0.,Y=0.;
    for (IndexType J=0;J<5;++J)
    {
        const auto P=V.At(A+6+J);
        X+=P.P[0]/5.;
        Y+=P.P[1]/5.;
    }
    const double DX=Waist.P[0]-X,DY=Waist.P[1]-Y,R=std::sqrt(DX*DX+DY*DY);
    if (!(R>=5. && R<=60. && std::abs(X)<50000. && std::abs(Y)<50000.)) return false;
    const Pose At{X,Y,Waist.P[2],DX/R,DY/R,R/Pattern::Radius};
    const auto Edge=[&](const Vertex& P){return ((P.P[0]-X)*At.C+(P.P[1]-Y)*At.S)/At.Scale;};
    const double Top=Edge(First),Foot=Edge(Bottom);
    const double Up=(First.P[2]-At.Z)/At.Scale,Down=(At.Z-Bottom.P[2])/At.Scale;
    if (!(Top>5. && Top<19. && Foot>5. && Foot<19. && Up>6. && Up<40. && Down>6. && Down<40.)) return false;
    const float U0=First.UV[0],U1=V.At(A+5).UV[0],V0=First.UV[1],VM=Waist.UV[1],V1=Bottom.UV[1];
    if (std::abs(U1-U0-.226f)>.001f || std::abs(VM-.625f)>.001f || std::abs(V1-.738f)>.001f) return false;
    auto& Shape=Styles[Cell];
    if (Shape.Instances.empty()) Shape={Top,Foot,Up,Down,U0,U1,V0,VM,V1,{}};
    const double Sizes[]={Shape.Top,Pattern::Radius,Pattern::Radius,Shape.Foot};
    const double Heights[]={Shape.Up,0.,0.,-Shape.Down};
    const float Rows[]={Shape.V0,Shape.VM,Shape.VM,Shape.V1};
    for (IndexType J=0;J<24;++J)
    {
        const auto Point=V.At(A+J);
        const IndexType K=J/6;
        const double Angle=Turn*(J%6)/5.;
        Vertex Test{};
        Test.P[0]=float(Sizes[K]*std::cos(Angle));
        Test.P[1]=float(-Sizes[K]*std::sin(Angle));
        Test.P[2]=float(Heights[K]);
        At.Place(Test);
        for (int D=0;D<3;++D) if (std::abs(Test.P[D]-Point.P[D])>.085f) return false;
        for (float C:Point.Colour) if (std::abs(C-1.f)>.001f) return false;
        if (std::abs(Point.UV[0]-Shape.U0-(Shape.U1-Shape.U0)*(J%6)*.2f)>.0001f ||
            std::abs(Point.UV[1]-Rows[K])>.0001f) return false;
    }
    Shape.Instances.push_back(At);
    return true;
}

// Only the 20 paper triangles are replaced. Keep every tag, post,
// carved aperture and tree at its precise authored position.
struct Layout
{
    Pattern Styles[2];
    Mesh Rest;
    IndexType Count=0;

    bool Read(const View& V)
    {
        *this=Layout{};
        if (V.Vertices>131072 || V.Indices>786432) return false;
        std::vector<IndexType> Remap(V.Vertices,~IndexType(0));
        for (IndexType T=0;T<V.Indices;)
        {
            if (Identify(V,T,Styles))
            {
                if (++Count>MaxLamps) return false;
                T+=60;
                continue;
            }
            for (int K=0;K<3;++K)
            {
                const auto I=V.Index(T++);
                auto& J=Remap[I];
                if (J==~IndexType(0))
                {
                    J=IndexType(Rest.Points.size());
                    Rest.Points.push_back(V.At(I));
                }
                Rest.Corners.push_back(J);
            }
        }
        Rest.Complete();
        return Count && Rest.Indices && Rest.Indices+60*Count==V.Indices;
    }
};

// Align the fine raised ribs with the ink lines painted at y=12+18k on
// the source sheet. The coarser shapes drop the relief before it aliases.
// A near rim returns towards the hollow opening, never a solid end cap.
inline Mesh Mould(const Pattern& Form,unsigned Level)
{
    Mesh Out;
    const IndexType Sides=Level==0 ? 40 : Level==1 ? 15 : 5;
    const auto Ring=[&](double R,double Z,double DRadius,double DHeight,float V,float Tint,bool Connect)
    {
        const double Length=std::sqrt(DRadius*DRadius+DHeight*DHeight);
        const auto First=IndexType(Out.Points.size());
        for (IndexType J=0;J<=Sides;++J)
        {
            const double A=Turn*(J%Sides)/Sides;
            const double C=std::cos(A),S=-std::sin(A);
            Vertex P{};
            P.P[0]=float(R*C); P.P[1]=float(R*S); P.P[2]=float(Z);
            P.N[0]=float(-C*DHeight/Length); P.N[1]=float(-S*DHeight/Length); P.N[2]=float(DRadius/Length);
            P.UV[0]=Form.U0+(Form.U1-Form.U0)*float(J)/float(Sides); P.UV[1]=V;
            // Keep UV0 exactly on the original sheet. The second channel
            // is the continuous cylinder shared by all three sizes.
            P.Tags[0]=float(J)/float(Sides);
            P.Tags[1]=1.f+(V-Form.V0)/(Form.V1-Form.V0);
            P.Colour[0]=P.Colour[1]=P.Colour[2]=Tint; P.Colour[3]=1.f;
            Out.Points.push_back(P);
            if (Connect && J<Sides)
            {
                const auto A0=First+J-Sides-1,B0=First+J;
                Out.Corners.insert(Out.Corners.end(),{A0,B0,A0+1,B0,B0+1,A0+1});
            }
        }
    };
    constexpr double R=Pattern::Radius;
    if (Level>=2)
    {
        Ring(Form.Top, Form.Up,R-Form.Top,-Form.Up,Form.V0,1.f,false);
        Ring(R,0.,R-Form.Top,-Form.Up,Form.VM,1.f,true);
        Ring(R,0.,Form.Foot-R,-Form.Down,Form.VM,1.f,false);
        Ring(Form.Foot,-Form.Down,Form.Foot-R,-Form.Down,Form.V1,1.f,true);
        Out.Complete();
        return Out;
    }
    struct Row { double V,Z,Radius; float Shade; };
    std::vector<Row> Rows;
    const auto Add=[&](double V,double Inset=0.,float Shade=1.f)
    {
        const bool Above=V<Form.VM;
        const double Q=Above ? (Form.VM-V)/(Form.VM-Form.V0) : (V-Form.VM)/(Form.V1-Form.VM);
        const double Gap=R-(Above ? Form.Top : Form.Foot);
        const double Z=(Above ? Form.Up : -Form.Down)*Q;
        Rows.push_back({V,Z,R-Gap*Q*Q*(.55+.45*Q*Q)-Inset,Shade});
    };
    Add(Form.V0);
    if (Level==0)
    {
        // Two gently darkened shoulders give the thin frame a soft
        // response even without high-frequency normal mapping.
        for (int Y=12;Y<256;Y+=18)
        {
            const double V=.5+Y/1024.;
            if (V<=Form.V0+.003 || V>=Form.V1-.003) continue;
            Add(V-.0028,.12,.94f);
            Add(V,0.,.99f);
            Add(V+.0028,.12,.94f);
        }
    }
    else for (int I=1;I<8;++I) Add(Form.V0+(Form.V1-Form.V0)*I/8.);
    Add(Form.V1);
    if (Level==0)
    {
        Ring(Form.Top-1.1,Form.Up-.22,1.1,.22,Form.V0+.002f,.54f,false);
        Ring(Form.Top,Form.Up,1.1,.22,Form.V0,.74f,true);
    }
    for (std::size_t J=0;J<Rows.size();++J)
    {
        const auto& P=Rows[J];
        const auto& A=Rows[J ? J-1 : 0];
        const auto& B=Rows[std::min(J+1,Rows.size()-1)];
        Ring(P.Radius,P.Z,B.Radius-A.Radius,B.Z-A.Z,float(P.V),P.Shade,J!=0);
    }
    if (Level==0)
    {
        Ring(Form.Foot,-Form.Down,-1.1,.22,Form.V1,.74f,false);
        Ring(Form.Foot-1.1,-Form.Down+.22,-1.1,.22,Form.V1-.002f,.54f,true);
    }
    Out.Complete();
    return Out;
}

// The single wish lantern already has a live transform. Fold its paper
// and original tag into one mesh so they cannot drift apart or linger.
inline Mesh Wish(const Layout& Source,unsigned Level)
{
    if (Source.Count!=1) return {};
    const auto& Form=Source.Styles[Source.Styles[0].Instances.empty()?1:0];
    Mesh Body=Mould(Form,Level);
    for (auto& P:Body.Points) Form.Instances.front().Place(P);
    const auto Offset=Body.Vertices;
    Body.Points.insert(Body.Points.end(),Source.Rest.Points.begin(),Source.Rest.Points.end());
    for (const auto I:Source.Rest.Corners) Body.Corners.push_back(I+Offset);
    Body.Complete();
    return Body;
}
}
