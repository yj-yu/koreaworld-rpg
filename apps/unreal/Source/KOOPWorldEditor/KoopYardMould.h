#pragma once
#include "KoopLanternMould.h"
#include <initializer_list>
#include <utility>

// Centimetres in the original moving part's local frame. A failed fit
// leaves that slot on its original mesh, motion and material.
namespace KoopTurning
{
using KoopPaper::Mesh;
using KoopPaper::View;
using KoopPaper::Vertex;
using KoopPaper::IndexType;
using KoopPaper::Turn;
enum Finish { Plain, Timber, EndGrain, Cord, Steel, Copper, Plate };

// UV (0,1) is the solid unpainted corner of both clamped sheets.
// Do not exchange their material if that cell starts carrying artwork.
inline bool Neutral(const KoopTexture::View& Sheet,bool Glow)
{
    if (!Sheet.Pixels || !Sheet.Width || !Sheet.Height || Sheet.Mode!=0 ||
        Sheet.WrapS!=1 || Sheet.WrapT!=1) return false;
    const auto P=Sheet.Pixels+4ull*Sheet.Width*(Sheet.Height-1);
    const unsigned Value=Glow ? 0u : 255u;
    return P[0]==Value && P[1]==Value && P[2]==Value && P[3]==255;
}

struct V3
{
    double X=0.,Y=0.,Z=0.;
    V3 operator+(V3 B) const { return {X+B.X,Y+B.Y,Z+B.Z}; }
    V3 operator-(V3 B) const { return {X-B.X,Y-B.Y,Z-B.Z}; }
    V3 operator*(double K) const { return {X*K,Y*K,Z*K}; }
    double Dot(V3 B) const { return X*B.X+Y*B.Y+Z*B.Z; }
    V3 Cross(V3 B) const { return {Y*B.Z-Z*B.Y,Z*B.X-X*B.Z,X*B.Y-Y*B.X}; }
    double Length() const { return std::sqrt(Dot(*this)); }
    V3 Unit() const { const double D=Length(); return D>1.e-8 ? *this*(1./D) : V3{}; }
    void Store(float* Out) const { Out[0]=float(X); Out[1]=float(Y); Out[2]=float(Z); }
};
inline V3 Position(Vertex V) { return {V.P[0],V.P[1],V.P[2]}; }
inline V3 Ink(Vertex V) { return {V.Colour[0],V.Colour[1],V.Colour[2]}; }

struct Axis
{
    V3 O,Z,X,Y;
    V3 Along(double S) const { return O+Z*S; }
    V3 Radial(double A) const { return X*std::cos(A)+Y*std::sin(A); }
};
inline Axis Frame(V3 Base,V3 Direction,V3 Seam)
{
    const V3 Z=Direction.Unit(),Y=Z.Cross(Seam).Unit();
    return {Base,Z,Y.Cross(Z),Y};
}

struct Body
{
    Axis A;
    V3 Colour;
    double H=0.,Foot=0.,Top=0.;

    // The original builder emits two rings (last point repeats the
    // seam), followed by two triangles per sector. Recover both centres.
    bool Read(const View& Source,IndexType First,IndexType Tri,IndexType N)
    {
        if (First+2*(N+1)>Source.Vertices || 3*Tri+6*N>Source.Indices) return false;
        V3 Base,Tip;
        Colour=Ink(Source.At(First));
        for (IndexType I=0;I<N;++I)
        {
            const auto J=First+I,K=J+N+1;
            const IndexType Order[6]={J,K,J+1,K,K+1,J+1};
            for (int L=0;L<6;++L) if (Source.Index(3*Tri+6*I+L)!=Order[L]) return false;
            Base=Base+Position(Source.At(K));
            Tip=Tip+Position(Source.At(J));
        }
        Base=Base*(1./N);
        Tip=Tip*(1./N);
        const V3 Seam=Position(Source.At(First))-Tip;
        Foot=(Position(Source.At(First+N+1))-Base).Length();
        Top=Seam.Length();
        H=(Tip-Base).Length();
        if (!(Foot>.1 && Foot<=30. && Top>.1 && Top<=30. && H>.5 && H<=260.)) return false;
        A=Frame(Base,Tip-Base,Seam);
        if (A.X.Length()<.99) return false;
        for (IndexType I=0;I<=N;++I) for (int K=0;K<2;++K)
        {
            const auto P=Source.At(First+I+(N+1)*K);
            const auto D=A.Radial(-double(I)*Turn/N);
            if ((Position(P)-((K?Base:Tip)+D*(K?Foot:Top))).Length()>.04 ||
                (Colour-Ink(P)).Length()>.003) return false;
        }
        return true;
    }
};

struct Plan
{
    int Slot=0;
    Body Main,Shoulder,Handle,Lines[2],Hoops[2];
    V3 Corners[4],Dye;

    static bool Lid(const View& S,const Body& A,unsigned Start,unsigned Tri,unsigned N,bool EndFace)
    {
        const V3 Centre=A.A.Along(EndFace?A.H:0.);
        const double Radius=EndFace?A.Top:A.Foot;
        for (unsigned I=0;I<=N;++I)
        {
            const auto Rim=S.At(Start+N+I);
            if ((Position(Rim)-Centre-A.A.Radial(-double(I)*Turn/N)*Radius).Length()>.04 ||
                (Ink(Rim)-A.Colour).Length()>.003) return false;
            if (I==N) break;
            const auto Hub=S.At(Start+I);
            const unsigned J=3*(Tri+I);
            if ((Position(Hub)-Centre).Length()>.04 || (Ink(Hub)-A.Colour).Length()>.003 ||
                S.Index(J)!=Start+N+I+!EndFace || S.Index(J+1)!=Start+N+I+EndFace ||
                S.Index(J+2)!=Start+I) return false;
        }
        return true;
    }

    bool Read(const View& S,int Kind)
    {
        *this=Plan{};
        if (Kind!=1 && Kind!=2 && Kind!=4) return false;
        const IndexType N=Kind==1?114u:82u,T=Kind==1?84u:Kind==2?58u:56u;
        if (S.Vertices!=N || S.Indices!=3*T) return false;
        // The moving pieces use solid vertex colours on the neutral cell.
        // An artist adding maps, a mask or a different pattern owns it all.
        for (IndexType I=0;I<N;++I)
        {
            const auto V=S.At(I);
            if (std::abs(V.UV[0])>.0001f || std::abs(V.UV[1]-1.f)>.0001f ||
                V.Tags[0]!=0.f || V.Tags[1]!=0.f || std::abs(V.Colour[3]-1.f)>.001f ||
                Position(V).Length()>400.) return false;
            for (float C:V.Colour) if (C<0.f || C>1.f) return false;
        }
        if (Kind==1)
        {
            if (!Main.Read(S,0,0,9) || !Lid(S,Main,20,18,9,true) || !Lid(S,Main,39,27,9,false) ||
                Main.H<8.*Main.Top || Main.Top<5. ||
                std::abs(Main.Foot-Main.Top)>.02) return false;
            for (IndexType I=0;I<2;++I)
            {
                auto& L=Lines[I];
                auto& B=Hoops[I];
                if (!L.Read(S,58+10*I,36+8*I,4) || !B.Read(S,78+18*I,52+16*I,8) ||
                    L.H<Main.Top*9. || L.Top<.06*Main.Top || L.Top>.21*Main.Top ||
                    std::abs(L.Top-L.Foot)>.02 || std::abs(B.Top-B.Foot)>.02 ||
                    (L.A.O-B.A.Along(.5*B.H)).Length()>.05 ||
                    std::abs(L.A.Z.Dot(Main.A.Z))>.01 || B.A.Z.Dot(Main.A.Z)<.999 ||
                    B.Top<Main.Top*1.06 || B.Top>Main.Top*1.3 || B.H<2.2 || B.H<.24*B.Top || B.H>.85*B.Top) return false;
                const auto D=B.A.O-Main.A.O;
                if (D.Cross(Main.A.Z).Length()>.05 || D.Dot(Main.A.Z)<B.H ||
                    D.Dot(Main.A.Z)+2.*B.H>Main.H) return false;
            }
        }
        else
        {
            if (!Main.Read(S,0,0,8) || !Shoulder.Read(S,18,16,8) ||
                !Lid(S,Shoulder,36,32,8,true) || !Lid(S,Shoulder,53,40,8,false) ||
                !Handle.Read(S,70,48,Kind==2?5:3) || Main.A.Z.Dot(Shoulder.A.Z)<.999 ||
                (Main.A.Along(Main.H)-Shoulder.A.O).Length()>.04 ||
                std::abs(Main.Top-Shoulder.Foot)>.02 || std::abs(Handle.Top-Handle.Foot)>.02 ||
                (Main.Colour-Shoulder.Colour).Length()>.003) return false;
            if (Kind==2)
            {
                const auto Seat=Handle.A.O-Shoulder.A.O;
                if (!(Seat.Cross(Main.A.Z).Length()<Shoulder.Top && Seat.Dot(Main.A.Z)>0. &&
                    Seat.Dot(Main.A.Z)<Shoulder.H && Main.H>1. && Shoulder.H>1.4 &&
                    Main.Foot>2. && Main.Foot<Main.Top && Main.Top<Shoulder.Top &&
                    Handle.H>4.*Shoulder.Top && Handle.Top<.26*Shoulder.Top &&
                    std::abs(Handle.A.Z.Dot(Main.A.Z))<.32)) return false;
            }
            else
            {
                const auto Stem=Handle.A.O-Main.A.O;
                if (!(Stem.Cross(Main.A.Z).Length()<.06 && Stem.Dot(Main.A.Z)>0. &&
                    Stem.Dot(Main.A.Z)<Main.H && Main.H>.5*Main.Foot && Shoulder.H>.4*Main.Top &&
                    Shoulder.Top>1. && Main.Foot>Main.Top && Main.Top>Shoulder.Top &&
                    Handle.A.Z.Dot(Main.A.Z)<-.99 && Handle.H>1.5*Main.Foot &&
                    Handle.Top<Main.Foot*.1)) return false;
                Dye=Ink(S.At(78));
                for (int I=0;I<4;++I)
                {
                    Corners[I]=Position(S.At(78+I));
                    if ((Ink(S.At(78+I))-Dye).Length()>.003) return false;
                }
                const IndexType Sheet[6]={78,79,80,78,80,81};
                for (int I=0;I<6;++I) if (S.Index(162+I)!=Sheet[I]) return false;
                if (((Corners[0]+Corners[1])*.5-Handle.A.Along(Handle.H)).Length()>.05 ||
                    (Corners[1]-Corners[0]).Length()<5. ||
                    (Corners[2]-Corners[3]).Length()<5. ||
                    (Corners[2]-Corners[1]).Dot(Handle.A.Z)<5. ||
                    (Corners[2]-Corners[3]).Unit().Dot((Corners[1]-Corners[0]).Unit())<.999 ||
                    std::abs((Corners[1]-Corners[0]).Unit().Dot(Handle.A.Z))>.01 ||
                    ((Corners[2]+Corners[3])*.5-Handle.A.O).Cross(Handle.A.Z).Length()>.05) return false;
            }
        }
        Slot=Kind;
        return true;
    }
};

// Profile distances are measured along the recovered axis. The angular
// coordinate is continuous through the duplicated seam. Use the same
// vertex layout as the lanterns so the editor can build all three sizes.
struct Section { double S,R,Gain; };
struct Shop
{
    Mesh Out;
    int Level=0;
    IndexType Mark() const { return IndexType(Out.Points.size()); }

    void Point(V3 At,V3 Normal,V3 Dye,Finish Material,double U,double V,double Radius)
    {
        Vertex P{};
        At.Store(P.P);
        Normal.Store(P.N);
        Dye.Store(P.Colour);
        for (auto& C:P.Colour) C=std::clamp(C,0.f,1.f);
        P.Colour[3]=1.f;
        P.UV[0]=float(U);
        P.UV[1]=float(V);
        P.Tags[0]=float(Radius*.01);
        P.Tags[1]=float(Material);
        Out.Points.push_back(P);
    }
    void Link(IndexType First,IndexType Sides)
    {
        for (IndexType J=0;J<Sides;++J)
        {
            const auto A=First+J,B=A+Sides+1;
            Out.Corners.insert(Out.Corners.end(),{A,B,A+1,B,B+1,A+1});
        }
    }
    void Spin(const Axis& A,V3 Dye,Finish Material,IndexType Sides,std::initializer_list<Section> Profile)
    {
        const auto* First=Profile.begin();
        const auto* Last=Profile.end()-1;
        double Travel=0.;
        for (auto P=First;P<=Last;++P)
        {
            const auto Start=Mark();
            const auto& Prev=P==First?*P:P[-1];
            const auto& Next=P==Last?*P:P[1];
            if (P!=First) Travel+=std::hypot(P->R-Prev.R,P->S-Prev.S);
            const auto Difference=[](Section From,Section To)
            {
                return V3{To.S-From.S,From.R-To.R,0.}.Unit();
            };
            const auto Slope=(Difference(Prev,*P)+Difference(*P,Next)).Unit();
            for (IndexType I=0;I<=Sides;++I)
            {
                const double F=double(I)/Sides;
                const V3 D=A.Radial(Turn*F);
                Point(A.Along(P->S)+D*P->R,D*Slope.X+A.Z*Slope.Y,Dye*P->Gain,
                      Material,F,Travel*.01,P->R);
            }
            if (P!=First) Link(Start-Sides-1,Sides);
        }
    }
    void Disc(const Axis& A,V3 Dye,Finish Material,IndexType Sides,double At,double R,bool Positive)
    {
        const auto M=Mark();
        const auto Z=A.Z*(Positive?1.:-1.);
        Point(A.Along(At),Z,Dye,Material,0.,0.,R);
        for (IndexType I=0;I<Sides;++I)
        {
            const double Angle=Turn*I/Sides;
            Point(A.Along(At)+A.Radial(Angle)*R,Z,Dye,Material,.01*R*std::cos(Angle),.01*R*std::sin(Angle),R);
            const auto J=M+1+I,K=M+1+(I+1)%Sides;
            Out.Corners.insert(Out.Corners.end(),{M,Positive?K:J,Positive?J:K});
        }
    }
    void Stud(const Axis& A,V3 Dye,Finish Material,double R,IndexType N)
    {
        Spin(A,Dye,Material,N,{{-.31*R,R,.56},{0.,R,1.02},{.24*R,.82*R,1.3},{.39*R,.45*R,.97}});
        Disc(A,Dye,Material,N,.39*R,.45*R,true);
    }

    // Three laid strands with their own helical normals. Stop at the
    // ceiling anchor. Only the close mesh needs individual fibres.
    void Lay(const Body& L,double Start)
    {
        const double R=L.Foot,H=L.H-Start;
        if (Level!=0)
        {
            Spin(L.A,L.Colour,Cord,8,{{Start,R,.75},{L.H,R,1.}});
            return;
        }
        const double Frequency=Turn/(11.*R);
        const IndexType Steps=IndexType(std::clamp(std::ceil(H*Frequency*18./Turn),32.,384.));
        constexpr IndexType N=9;
        for (int K=0;K<3;++K) for (IndexType I=0;I<=Steps;++I)
        {
            const auto First=Mark();
            const double S=H*I/Steps;
            const V3 D=L.A.Radial(Frequency*S+Turn*K/3.);
            const V3 Tangent=L.A.Z+L.A.Z.Cross(D)*(.53*R*Frequency);
            const Axis Strand=Frame(L.A.Along(Start+S)+D*(.53*R),Tangent,D);
            for (IndexType J=0;J<=N;++J)
            {
                const V3 Normal=Strand.Radial(Turn*J/N);
                const double Shade=.85+.05*K+.17*Normal.Dot(D);
                V3 At=Strand.O+Normal*(.47*R);
                if (I==Steps) At=At-L.A.Z*(At-Strand.O).Dot(L.A.Z);
                Point(At,Normal,L.Colour*Shade,Cord,double(J)/N,S*.01,.47*R);
            }
            if (I) Link(First-N-1,N);
        }
        for (int J=0;J<6;++J)
        {
            const double S=Start+1.46*R+J*.295*R;
            Spin(L.A,L.Colour,Cord,24,{{S,.89*R,.6},{S+.072*R,1.08*R,1.04},
                {S+.25*R,1.08*R,1.02},{S+.33*R,.9*R,.56}});
        }
    }

    void Striker(const Plan& P)
    {
        const auto& Wood=P.Main;
        const IndexType N=Level==0?96u:24u;
        const double H=Wood.H,R=Wood.Top,B=.057*R;
        Spin(Wood.A,Wood.Colour,Timber,N,{{0.,R-B,.91},{.42*B,R-.18*B,1.07},{B,R,.99},
            {H-B,R,.99},{H-.42*B,R-.18*B,1.07},{H,R-B,.91}});
        Disc(Wood.A,Wood.Colour*1.08,EndGrain,N,0.,R-B,false);
        Disc(Wood.A,Wood.Colour*1.08,EndGrain,N,H,R-B,true);
        for (int I=0;I<2;++I)
        {
            const auto& Band=P.Hoops[I];
            const auto& Rope=P.Lines[I];
            const double D=Band.H,U=Band.Foot,M=U*.967;
            Spin(Band.A,Band.Colour,Steel,N,{{0.,R-.12,.49},{0.,U-.41,1.05},{.16,U-.14,1.58},
                {.34,U,1.02},{.62,U,.83},{.83,M,.64},{D-.83,M,.87},{D-.62,U,1.15},
                {D-.34,U,.86},{D-.16,U-.14,1.27},{D,U-.41,.9},{D,R-.12,.5}});
            if (!Level)
            {
                for (int J=0;J<12;++J)
                {
                    const auto Dir=Band.A.Radial(Turn*J/12.);
                    if (Dir.Dot(Rope.A.Z)>.94) continue;
                    Stud(Frame(Band.A.Along(.5*D)+Dir*M,Dir,Band.A.Z),Band.Colour*1.2,Steel,.071*U,12);
                }
                const double V=Rope.Foot;
                Spin(Rope.A,Band.Colour,Steel,32,{{M-V,1.34*V,.62},{M+.36*V,1.34*V,1.1},
                     {M+.54*V,1.21*V,1.35},{M+.54*V,.82*V,.59}});
            }
            Lay(Rope,M-.2*Rope.Foot);
        }
    }


    // The dipped bowl has thickness, a rolled mouth, a foot and a
    // darker inside. The axis of the socket is the original tilted handle.
    void Ladle(const Plan& P)
    {
        const auto& Cup=P.Main;
        const auto& Stem=P.Handle;
        const double Base=Cup.Foot,M=Cup.Top,T=P.Shoulder.Top;
        const double Y=Cup.H,H=Y+P.Shoulder.H,W=.042*T;
        const IndexType N=Level==0 ? 80u : 24u;
        Spin(Cup.A,Cup.Colour,Copper,N,{
            {0.,.95*Base,.64},{.16*Y,Base,.75},{.67*Y,.87*M,.93},{Y,M,.96},
            {Y+.42*(H-Y),M+.52*(T-M),1.04},{H-1.1*W,T-.61*W,.88},
            {H-.77*W,T,1.04},{H-.21*W,T,1.21},{H,T-.58*W,1.26},
            {H-.18*W,T-1.15*W,.97},{H-.82*W,T-1.35*W,.86},
            {Y+.37*(H-Y),M-.32*W,.72},{Y,M-1.25*W,.65},{.68*Y,M*.76,.61},{1.35*W,Base*.86,.5}});
        Disc(Cup.A,Cup.Colour*.64,Copper,N,0.,.95*Base,false);
        Disc(Cup.A,Cup.Colour*.52,Copper,N,1.35*W,.86*Base,true);
        const double R=Stem.Foot,L=Stem.H;
        const IndexType D=Level==0 ? 36u : 10u;
        Spin(Stem.A,Stem.Colour,Timber,D,{{0.,R,.67},{2.*R,R*.84,.95},{L*.82,R*.91,1.04},
            {L-1.4*R,R,1.02},{L-.29*R,R,.94},{L,R*.79,.86}});
        Disc(Stem.A,Stem.Colour*.67,EndGrain,D,0.,R,false);
        Disc(Stem.A,Stem.Colour,EndGrain,D,L,R*.79,true);
        Spin(Stem.A,Cup.Colour,Copper,D,{{.8*R,R*.89,.63},{1.2*R,R*1.08,.81},
            {3.98*R,R,1.03},{4.1*R,R*1.05,1.15},{4.32*R,R*.85,.82}});
        if (!Level)
        {
            Stud(Frame(Stem.A.Along(2.65*R)+Stem.A.X*R,Stem.A.X,Stem.A.Z),Cup.Colour,Copper,.23*R,14);
            for (int I=0;I<3;++I)
            {
                const double S=L-R*(1.65+.52*I);
                Spin(Stem.A,Stem.Colour*.64,Timber,D,{{S,.96*R,.73},{S+.08*R,1.05*R,1.2},
                    {S+.19*R,1.05*R,1.23},{S+.25*R,.96*R,.69}});
            }
        }
    }
    void Panel(V3 A,V3 B,V3 C,V3 D,V3 Colour,Finish Kind)
    {
        const auto N=(D-A).Cross(B-A).Unit();
        const auto I=Mark();
        Point(A,N,Colour,Kind,0.,0.,0.);
        Point(B,N,Colour,Kind,1.,0.,0.);
        Point(C,N,Colour,Kind,1.,1.,0.);
        Point(D,N,Colour,Kind,0.,1.,0.);
        Out.Corners.insert(Out.Corners.end(),{I,I+1,I+2,I,I+2,I+3});
    }

    void Chime(const Plan& P)
    {
        const auto& Bell=P.Main;
        const auto& Line=P.Handle;
        const double R=Bell.Foot,M=Bell.Top,T=P.Shoulder.Top;
        const double Y=Bell.H,H=Y+P.Shoulder.H,W=.063*R;
        const IndexType N=Level==0?80u:20u;
        // An open mouth with an inner return, raised lip and shoulder.
        Spin(Bell.A,Bell.Colour,Copper,N,{
            {H-W,T*.85,.52},{Y,M-W,.58},{.85*W,R-1.2*W,.63},
            {.1*W,R-W,.79},{0.,R-.3*W,1.18},{.32*W,R,1.07},{.92*W,R,.97},
            {1.16*W,R-.4*W,.76},{Y*.68,M+.28*(R-M),1.06},{Y,M,.94},
            {Y+.27*(H-Y),M*.96,.98},{H-.77*W,T,1.12},{H-.22*W,T*1.03,1.08},{H,T*.92,.85}});
        Disc(Bell.A,Bell.Colour*.53,Copper,N,H-W,T*.85,false);
        Disc(Bell.A,Bell.Colour*.9,Copper,N,H,T*.92,true);
        if (!Level)
        {
            for (int I=0;I<18;++I)
            {
                const auto D=Bell.A.Radial(Turn*I/18.);
                Stud(Frame(Bell.A.Along(Y+.68)+D*(M-.15),D,Bell.A.Z),Bell.Colour,Copper,.35,10);
            }
        }
        const double L=Line.H,V=Line.Top;
        const double Root=(Bell.A.Along(H-W)-Line.A.O).Dot(Line.A.Z);
        Spin(Line.A,Line.Colour,Steel,Level==0?14u:6u,{{Root,V,.91},{L,V,.98}});
        const Axis Knob=Frame(Line.A.O,Line.A.Z,Line.A.X);
        const IndexType K=Level==0?28u:10u;
        Spin(Knob,Bell.Colour*.85,Copper,K,{{-4.*V,V,.56},{-2.6*V,3.4*V,.74},{0.,4.5*V,.93},
            {2.55*V,3.5*V,1.14},{4.*V,V,.81}});
        const auto* C=P.Corners;
        const auto D=(C[3]-C[0]).Cross(C[1]-C[0]).Unit()*.075;
        Panel(C[0]+D,C[1]+D,C[2]+D,C[3]+D,P.Dye,Plate);
        Panel(C[1]-D,C[0]-D,C[3]-D,C[2]-D,P.Dye,Plate);
        for (int I=0;I<4;++I)
        {
            const auto A=C[I],B=C[(I+1)%4];
            Panel(B+D,A+D,A-D,B-D,P.Dye*.76,Copper);
        }
        for (double Sign:{-1.,1.})
        {
            const auto Bolt=Line.A.Along(L+2.5*V)+D*Sign;
            Stud(Frame(Bolt,D*Sign,Line.A.Z),Bell.Colour,Copper,V*1.42,K);
        }
    }
};

inline Mesh Mould(const Plan& P,int Level)
{
    Shop Builder;
    Builder.Level=Level;
    if (P.Slot==1) Builder.Striker(P);
    if (P.Slot==2) Builder.Ladle(P);
    if (P.Slot==4) Builder.Chime(P);
    Builder.Out.Complete();
    return std::move(Builder.Out);
}
}
