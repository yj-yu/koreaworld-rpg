#pragma once

#include "KoopGatePanels.h"

// gen_gwanghwamun_gate.py uses the same UVs for several different
// traditions of painted timber. The final atlas, not a filename, tells
// us which shutter and which arrangement of rafter ends is present.
namespace KoopGate
{
class Timber : public Panels
{
    enum class Work { None, Rafter, End, Lotus, Grille, Shutter, Frame };
    bool Compact=false;

    struct Panel
    {
        Id Start=0;
        Work Kind=Work::None;
        bool Positive=false;
        Point Paint{};
        Vec P[4]{};
        double Left=0.,Top=0.,Width=0.,Height=0.;
        double Span=0.,Run=0.;

        // A single face can slope in both directions at a roof hip.
        // Follow its four corners, retaining the two opposite UV orders.
        bool Read(const Quad& Q,double X,double Y,double W,double H)
        {
            Left=X;
            Top=Y;
            Width=W;
            Height=H;
            Start=Q.FaceAt;
            Paint=Q.P[0];
            bool Used[4]{};
            for (const auto& V:Q.P)
            {
                const double U=V.UV[0]*1024.-X,T=V.UV[1]*1024.-Y;
                const int I=(Near(U,0.) ? 0 : 1)+(Near(T,0.) ? 0 : 2);
                if (Used[I] || !Near(U,I&1 ? W : 0.) || !Near(T,I&2 ? H : 0.)) return false;
                for (int K=0;K<4;++K) if (V.Colour[K]!=Paint.Colour[K]) return false;
                Used[I]=true;
                P[I]=Position(V);
            }
            for (int I=0;I<4;++I)
            {
                const Vec A=Delta(P[(I&2)+1],P[I&2]),B=Delta(P[(I&1)+2],P[I&1]);
                const double Side=Dot(Unit(Cross(A,B)),Normal(Paint));
                if (std::abs(Side)<.72 || (I && Positive!=(Side>0.))) return false;
                Positive=Side>0.;
                Span+=Length(A)*.25;
                Run+=Length(B)*.25;
            }
            return true;
        }

        Point Sample(double X,double Y,double Rise,double Shadow) const
        {
            const double U=X/Width,V=Y/Height;
            const Vec A=Mix(P[0],P[1],U),B=Mix(P[2],P[3],U);
            const Vec Along=Delta(Mix(P[1],P[3],V),Mix(P[0],P[2],V));
            const Vec Out=Unit(Cross(Along,Delta(B,A)));
            return AtPoint(Paint,Add(Mix(A,B,V),Out,Positive ? Rise : -Rise),
                           (Left+X)/1024.,(Top+Y)/1024.,int(Kind),Shadow);
        }
    };

    struct Chart
    {
        bool Palace=false;
        const std::uint8_t* Pixels=nullptr;
        std::vector<Panel> Pieces;

        int Channel(int X,int Y,int C) const {return Pixels[(Y*1024+X)*4+C];}
        bool ReadPaint(const KoopTexture::View& Day)
        {
            if (!Day.Pixels || Day.Mode || Day.WrapS || Day.WrapT || Day.Width!=1024 || Day.Height!=1024) return false;
            Pixels=Day.Pixels;
            // The city shutters have a light spiral around a dark
            // centre. Gwanghwamun has the opposite pair of samples.
            Palace=Channel(320,488,1)>Channel(320,522,1);
            for (int X:{320,448})
            {
                const int Difference=Channel(X,488,1)-Channel(X,522,1);
                if ((Palace ? Difference : -Difference)<45) return false;
            }
            for (int I=0;I<8;++I)
            {
                const int X=547+63*I;
                const int Y=Palace ? 532 : 508;
                if (Channel(X,447,1)<Channel(X-31,447,1)+28 ||
                    Channel(X,Y,1)<145 || Channel(X,Y,2)<190) return false;
            }
            return Channel(64,616,1)>145 && Channel(64,616,2)>190;
        }

        bool Read(const KoopGeometry::View& Source,const KoopTexture::View& Day,std::vector<unsigned char>& Taken)
        {
            if (!ReadPaint(Day) || Source.Vertices<1000 || Source.Vertices>100000 || Source.Indices>300000) return false;
            for (Id I=0;I<Source.Vertices;++I)
            {
                const Point P=Source.At(I);
                if (P.Tags[0] || P.Tags[1]) return false;
                for (int K=0;K<3;++K) if (std::abs(P.P[K])>20000.) return false;
            }
            Taken.resize(Source.Indices/3);
            int Rafters=0,Ends=0,Flowers=0,Windows=0;
            for (Id I=0;I<Source.Indices;I+=3)
            {
                double X=1024.,Y=1024.;
                for (Id J=0;J<3;++J)
                {
                    const Point P=Source.At(Source.Index(I+J));
                    X=std::min(X,1024.*P.UV[0]);
                    Y=std::min(Y,1024.*P.UV[1]);
                }
                const bool Beam=Near(X,515.) && Near(Y,427.);
                const bool End=Near(X,451.) && Near(Y,947.);
                const bool Window=Near(X,259.) && Near(Y,427.);
                const bool Flower=Near(X,3.) && Near(Y,555.);
                if (!Beam && !End && !Window && !Flower) continue;
                Quad Q;
                Panel F;
                if (!Q.Read(Source,I)) return false;
                if (Beam)
                {
                    if (!F.Read(Q,515.,427.,506.,122.) || F.Span<120. || F.Span>420. ||
                        F.Run<40. || F.Run>450. || F.Paint.N[2]>-.55) return false;
                    F.Kind=Work::Rafter;
                    ++Rafters;
                }
                else if (End)
                {
                    if (!Palace || !F.Read(Q,451.,947.,250.,58.) || F.Span<160. || F.Span>400. ||
                        F.Run<18. || F.Run>30. || std::abs(F.Paint.N[2])>.1) return false;
                    F.Kind=Work::End;
                    ++Ends;
                }
                else if (Window)
                {
                    if (!F.Read(Q,259.,427.,250.,122.) || F.Span<120. || F.Span>300. ||
                        F.Run<65. || F.Run>160. || std::abs(F.Paint.N[2])>.1) return false;
                    F.Kind=Palace ? Work::Grille : Work::Shutter;
                    ++Windows;
                }
                else
                {
                    // Other surfaces of the cantilever blocks use
                    // the same flower. Keep their box corners intact.
                    if (!F.Read(Q,3.,555.,122.,122.)) return false;
                    if (F.Run>25.) {I+=3;continue;}
                    if (F.Span<17. || F.Span>38. || F.Run<16. || std::abs(F.Paint.N[2])>.1) return false;
                    F.Kind=Work::Lotus;
                    ++Flowers;
                }
                Pieces.push_back(F);
                Taken[I/3]=Taken[I/3+1]=1;
                I+=3;
            }
            return Rafters>=16 && Rafters<=256 && Windows>=8 && Windows<=96 && Flowers>0 && Flowers<=1024 &&
                (Palace ? 2*Ends==Rafters : Ends==0 && Flowers==8*Rafters);
        }
    };
    // Eight longitudinal painted cylinders per strip. Read a separate
    // breadth at each end, including the sharp taper in a hip. Plane the
    // last few cm back to the exact joint with the adjacent fascia.
    bool Rafters(const Panel& F)
    {
        std::vector<Point> Strip;
        // All neighbouring strips share these edge samples.
        const double T=std::min(.117,7./F.Run);
        // Keep the circular shoulder and each longitudinal join on both levels.
        const int Columns=2+8*(Compact ? 9 : 13);
        for (double V:{0.,.011,.043,.117,.32,.66,.883,.957,.989,1.})
        {
            if (Compact && (V==.32 || V==.66)) continue;
            const double Span=Length(Delta(Mix(F.P[1],F.P[3],V),Mix(F.P[0],F.P[2],V)));
            const double Radius=std::min(14.,Span*27./506.);
            const double Join=Ease(0.,T,std::min(V,1.-V));
            auto Put=[&](double X,double Dome)
            {
                const double Rise=Radius*Dome*.82*Join;
                Strip.push_back(F.Sample(X,F.Height*V,Rise,(1.-Dome)*.78+.22*(1.-Join)));
            };
            Put(0.,0.);
            for (int I=0;I<8;++I)
            {
                const double Centre=32.5+63.*I;
                for (int K=-6;K<=6;++K)
                {
                    if (Compact && (std::abs(K)==1 || std::abs(K)==3)) continue;
                    const double A=K*3.141592653589793/12.;
                    Put(Centre+27.*std::sin(A),std::max(0.,std::cos(A)));
                }
            }
            Put(F.Width,0.);
        }
        return Grid(Columns,int(Strip.size())/Columns,Strip,F.Positive);
    }

    // A rectangular painted end meets its circular arris along rays.
    // Keep the rectangular boundary against the beam, then close the
    // shallow carving at a single centre. Do not stack another face on it.
    bool Flower(const Panel& F,bool Palace,double Left,double Right,double X,double Y,double RX,double RY)
    {
        const int Sectors=Compact ? 16 : 32;
        std::vector<Point> Disk;
        const double Scale=std::min(RX*F.Span/F.Width,RY*F.Run/F.Height);
        for (double R:{1.2,1.,.923,.854,.76,.56,.394,.255,.147,0.})
        {
            // The short profile still samples both sides of all eight petals.
            if (Compact && (R==.923 || R==.255 || R==.147 || R==(Palace ? .394 : .56))) continue;
            for (int J=0;J<=Sectors;++J)
            {
                const double Angle=(J%Sectors)*6.283185307179586/Sectors;
                const double C=std::cos(Angle),S=std::sin(Angle);
                if (R>1.)
                {
                    const double D=std::max(std::abs(C),std::abs(S));
                    Disk.push_back(F.Sample(Blend(Left,Right,.5+.5*C/D),F.Height*(.5+.5*S/D),0.,.62));
                    continue;
                }
                const double Lobe=.5+.5*std::cos(Angle*8.);
                const double Petal=Palace ? Ease(.28,.50,R)*(1.-Ease(.59,.80,R)) :
                    Ease(.18,.39,R)*(1.-Ease(.42,.63,R));
                const double Belt=Ease(.76,.854,R)*(1.-Ease(.923,1.,R));
                const double Button=1.-Ease(.13,.254,R);
                const double Height=Scale*(.10*Belt+.07*Button+.063*Petal*(.3+.7*Lobe)+.061*(1.-R*R));
                const double Seat=.65*(1.-std::max({Belt,Button,Petal*(.5+.5*Lobe)}));
                Disk.push_back(F.Sample(X+RX*C*R,Y+RY*S*R,Height,Seat));
            }
        }
        // Increasing radius runs in the opposite direction to our rows.
        return Grid(Sectors+1,int(Disk.size()/(Sectors+1)),Disk,F.Positive,true);
    }
    bool Ends(const Panel& F,bool Palace)
    {
        if (F.Kind==Work::Lotus)
        {
            const double Radius=Palace ? 57. : 59.;
            return Flower(F,Palace,0.,F.Width,61.5,61.5,Radius,Radius);
        }
        // Four flowers compressed to half width, repeated twice.
        const double Centres[]={14.25,45.25,76.75,108.25,142.25,173.25,204.75,236.25};
        double Left=0.;
        for (int I=0;I<8;++I)
        {
            const double X=Centres[I];
            const double Right=I==7 ? F.Width : (X+Centres[I+1])*.5;
            if (!Flower(F,Palace,Left,Right,X,29.4,13.4,24.)) return false;
            Left=Right;
        }
        return true;
    }

    // Diagonal grille pitches in the repainted palace atlas are 13 px.
    // The city gates put two spiral leaves in the very same rectangle.
    std::vector<double> Knots(int Size,bool Palace) const
    {
        if (!Palace)
        {
            std::vector<double> Rows;
            for (int X=3;X<Size-3;X+=2) Rows.push_back(X);
            Rows.push_back(Size-3);
            return Rows;
        }
        std::vector<double> Rows={3.,5.,8.,10.,13.,15.,18.};
        if (Compact) Rows.push_back(21.);
        else for (int I=0;I<200;++I)
        {
            const double X=(Size==256 ? 12.5 : 13.5)+I*13./6.;
            if (X>=Size-19.43) break;
            if (X>19.43) Rows.push_back(X);
        }
        if (Compact) Rows.push_back(Size-21.);
        for (int I=6;I>=0;--I) Rows.push_back(Size-Rows[I]);
        return Rows;
    }

    static Point Grille(const Panel& F,double X,double Y)
    {
        const double Rim=std::min({X,256.-X,Y,128.-Y});
        const double M=std::abs(std::remainder(X-Y+118.,13.));
        const double N=std::abs(std::remainder(X+Y+117.,13.));
        const double D=std::min(M,N);
        const double Bar=1.-Ease(1.46,3.91,D);
        const double Frame=Ease(3.,5.,Rim)*(1.7+.83*Ease(8.,10.,Rim)-.57*Ease(13.,15.,Rim));
        // The compact frame keeps the same physical moulding. Its
        // inner rectangle takes crossing bevels from the material.
        const double H=Blend(Frame,F.Kind==Work::Frame ? 1.02 : .10+1.64*Bar,Ease(18.,20.45,Rim));
        return F.Sample(X-3.,Y-3.,H,1.-Ease(.05,1.9,H));
    }
    static Point Shutter(const Panel& F,const Chart& Layout,double X,double Y)
    {
        const double U=X<128. ? X : X-128.;
        const double Rim=std::min({U,128.-U,Y,128.-Y});
        const double R=std::hypot(U-64.5,Y-64.5);
        const double Border=Ease(3.,6.,Rim)*(1.2+.64*Ease(6.,8.,Rim)-.76*Ease(10.,12.,Rim));
        const double Band=Ease(13.,15.,Rim)*(1.-Ease(20.,22.,Rim));
        const bool Inlay=Layout.Channel(272,488,1)>Layout.Channel(272,488,2);
        const double Ring=Ease(36.,38.,R)*(1.-Ease(40.,42.,R));
        // Sample the light spiral inside the round reveal. The two
        // gates differ in paint colour and in the surrounding inlay.
        const int I=int(X)+256,J=int(Y)+424;
        // Trace a continuous centreline from the actual light and dark
        // inks. A tent over nine texels removes the staircase in the
        // original one-bit edge. Keep the low pass for subpixel coverage.
        double Mask=0.;
        if (R<40.)
        {
            const double Ink=Layout.Channel(320,488,1);
            const double Contrast=Layout.Channel(320,522,1)-Ink;
            for (int K=-4;K<=4;++K) for (int L=-4;L<=4;++L)
            {
                const double Weight=(5.-std::abs(K))*(5.-std::abs(L))/625.;
                Mask+=std::clamp((Layout.Channel(I+K,J+L,1)-Ink)/Contrast,0.,1.)*Weight;
            }
        }
        const double Carving=Ease(.20,.80,Mask);
        const double H=Blend(Border+(Inlay ? .58*Band : 0.),.08+1.1*Carving,
                             1.-Ease(35.,38.,R))+.96*Ring;
        const double Shade=Blend(1.-Mask,1.-Ease(.05,1.35,H),Ease(36.,39.,R));
        return F.Sample(X-3.,Y-3.,H,std::clamp(Shade,0.,1.));
    }
    // Keep the full samples where relief or ink changes. Merge flat
    // runs within each row, then stitch neighbouring rows exactly once.
    bool Leaves(const Panel& F,int W,int H,std::vector<Point>& Field)
    {
        Timber Full;
        if (W!=126 || H!=62 || Vertices+W*H>1200000 || Indices+6*(W-1)*(H-1)>6000000) return false;
        if (!Full.Grid(W,H,Field,F.Positive,false,true)) return false;
        struct Knot {int X; Id Index;};
        std::vector<Knot> Above,Row;
        const auto Join=[&](Id A,Id B,Id C)
        {
            if (F.Positive) Face(A,B,C);
            else Face(A,C,B);
        };
        for (int J=0;J<H;++J)
        {
            Row.clear();
            const auto P=[&](int I)->const Point& {return Full.At(J*W+I);};
            const auto Split=[&](auto&& Self,int A,int B)->void
            {
                // Bound the horizontal span to 26 chart pixels so that
                // a thin turn of the spiral never stretches across a rail.
                int Best=B-A>13 ? (B+A)/2 : 0;
                double Error=1.;
                for (int K=A+1;K<B;++K)
                {
                    const double T=double(K-A)/(B-A);
                    const double Shade=std::abs(Blend(P(A).Tags[1],P(B).Tags[1],T)-P(K).Tags[1]);
                    const Vec Offset=Delta(Mix(Position(P(A)),Position(P(B)),T),Position(P(K)));
                    const Vec Tilt=Delta(Mix(Normal(P(A)),Normal(P(B)),T),Normal(P(K)));
                    // Limit height error along a run to 2.5 mm. Give
                    // extra weight to the two sides of the colour break.
                    const bool Edge=std::abs(P(K).Tags[1]-.5f)<.26f;
                    const double E=std::max({(Edge ? 24. : 6.)*Shade,4*Length(Offset),2.25*Length(Tilt)});
                    if (E>Error) {Best=K; Error=E;}
                }
                if (!Best) return;
                Self(Self,A,Best);
                Row.push_back({Best,Place(P(Best))});
                Self(Self,Best,B);
            };
            Row.push_back({0,Place(P(0))});
            // Preserve both sides of the meeting stile, even on
            // the two rows where the cross rail is exactly flat.
            const int Centre=W/2;
            Split(Split,0,Centre-2);
            for (int I=Centre-2;I<=Centre+1;++I) Row.push_back({I,Place(P(I))});
            Split(Split,Centre+1,W-1);
            Row.push_back({W-1,Place(P(W-1))});
            // Follow the shortest diagonal. Across a tie, match
            // the ink just as the full resolution grid does.
            if (J) for (std::size_t A=0,B=0;A+1<Above.size() || B+1<Row.size();)
            {
                const auto U=Above[A],V=Row[B];
                const int Left=A+1<Above.size() ? Above[A+1].X-V.X : 2*W;
                const int Right=B+1<Row.size() ? Row[B+1].X-U.X : 2*W;
                if (Left<Right || (Left==Right &&
                    std::abs(At(Above[A+1].Index).Tags[1]-At(V.Index).Tags[1])<=
                    std::abs(At(Row[B+1].Index).Tags[1]-At(U.Index).Tags[1])))
                    Join(U.Index,V.Index,Above[++A].Index);
                else Join(U.Index,V.Index,Row[++B].Index);
            }
            Row.swap(Above);
        }
        return true;
    }

    bool Window(Panel F,const Chart& Layout)
    {
        if (Compact && Layout.Palace) F.Kind=Work::Frame;
        const auto Columns=Knots(256,Layout.Palace),Rows=Knots(128,Layout.Palace);
        std::vector<Point> Field;
        Field.reserve(Columns.size()*Rows.size());
        for (double Y:Rows) for (double X:Columns)
            Field.push_back(Layout.Palace ? Grille(F,X,Y) : Shutter(F,Layout,X,Y));
        if (Compact && !Layout.Palace) return Leaves(F,int(Columns.size()),int(Rows.size()),Field);
        return Grid(int(Columns.size()),int(Rows.size()),Field,F.Positive,false,true);
    }

public:
    bool Form(const KoopGeometry::View& Source,const KoopTexture::View& Day,bool Street=false)
    {
        *this=Timber{};
        Compact=Street;
        Chart Layout;
        std::vector<unsigned char> Taken;
        if (!Layout.Read(Source,Day,Taken)) return false;
        Retain(Source,Taken);
        for (const auto& F:Layout.Pieces)
        {
            const bool Ok=F.Kind==Work::Rafter ? Rafters(F) :
                F.Kind==Work::End || F.Kind==Work::Lotus ? Ends(F,Layout.Palace) : Window(F,Layout);
            if (!Ok)
            {
                *this=Timber{};
                return false;
            }
        }
        return true;
    }
};
}
