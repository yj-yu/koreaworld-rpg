#pragma once

#include "KoopGatePanels.h"
#include <cstring>
#include <map>
#include <utility>

// Read the rows drawn in gwanghwamun_paint.py and the original
// gen_gwanghwamun_gate.py. A tile chart provides the scale and bearing.
// Paired sides of a raised rib give it its own run, clipped at the hip.
namespace KoopGate
{
class Roof : public Panels
{
    struct Strip
    {
        // First along the eave, then along the next course uphill.
        Id FaceAt=0;
        int Level=0;
        Vec L{},R{},UpL{},UpR{};
        Point Start{},End{};
    };
    static double Fourth(double X) {const double XX=X*X;return XX*XX;}
    static Vec Ground(Vec A) {A[2]=0;return A;}

    // Profile the two original sheets by the spacing and number of
    // their painted overlaps. The roof colour and woodwork share UV0.
    struct Chart
    {
        int Rows=0;
        bool East=false;
        double Left=0,Right=0,Low=0;
        std::vector<Strip> Planks;

        bool Tile(const Point& P) const
        {
            return (Near(1024.*P.UV[0],Left) || Near(1024.*P.UV[0],Right)) &&
                P.UV[1]*1024.>=554.88 && P.UV[1]*1024.<=Low+.12;
        }
        bool AddStrip(const Quad& Q)
        {
            double Upper=1024.,Lower=0.;
            for (const auto& P:Q.P)
            {
                if (!Tile(P)) return false;
                Upper=std::min(Upper,1024.*P.UV[1]);
                Lower=std::max(Lower,1024.*P.UV[1]);
            }
            if (Upper+121.<Lower) return true; // Separate wall tiles.
            const double Step=(Low-555.)*.25;
            const int Level=int(std::round((Low-Lower)/Step));
            if (Level<0 || Level>3 || !Near(Lower,Low-Step*Level) || !Near(Upper,Low-Step*(Level+1))) return false;
            const Point* Vertex[4]{};
            for (const auto& P:Q.P)
            {
                const int I=(Near(1024.*P.UV[0],Left) ? 0 : 1)+(Near(1024.*P.UV[1],Lower) ? 0 : 2);
                if (Vertex[I] || !Near(1024.*P.UV[1],I<2 ? Lower : Upper)) return false;
                Vertex[I]=&P;
            }
            Planks.push_back({Q.FaceAt,Level,Position(*Vertex[0]),Position(*Vertex[1]),
                              Position(*Vertex[2]),Position(*Vertex[3]),*Vertex[0],*Vertex[3]});
            return true;
        }
    };


    static bool Cap(const Point& P) {return Near(P.UV[0]*1024.,144.) && Near(P.UV[1]*1024.,750.);}
    static bool ReadChart(const KoopGeometry::View& Source,const KoopTexture::View& Day,Chart& Layout)
    {
        if (!Day.Pixels || Day.Mode || Day.WrapS || Day.WrapT || Day.Width!=1024 || Day.Height!=1024 ||
            Source.Vertices<1000 || Source.Vertices>100000 || Source.Indices>300000) return false;
        bool Palace=false,City=false;
        for (Id I=0;I<Source.Vertices;++I)
        {
            const auto V=Source.At(I);
            if (V.Tags[0]!=0 || V.Tags[1]!=0) return false;
            for (int K=0;K<3;++K) if (std::abs(V.P[K])>20000.) return false;
            const double X=V.UV[0]*1024.,Y=V.UV[1]*1024.;
            if (Near(X,451.) && Near(Y,941.)) Palace=true;
            if (Near(X,515.) && Near(Y,1021.)) City=true;
        }
        if (Palace==City) return false;
        // The cap uses a single sample in the source. Only spread UV0
        // over adjacent texels if they have the very same pigment.
        for (int Y=744;Y<=756;++Y) for (int X=138;X<=150;++X)
            if (std::memcmp(Day.Pixels+4*(Y*1024+X),Day.Pixels+4*(750*1024+144),4)) return false;
        if (City)
        {
            // The apron was a single colour too. Use the same panel
            // swatch as the painted shutter to tell the city gates apart.
            for (int Y=716;Y<=728;++Y) for (int X=234;X<=246;++X)
                if (std::memcmp(Day.Pixels+4*(Y*1024+X),Day.Pixels+4*(722*1024+240),4)) return false;
            const auto* Coat=Day.Pixels+4*(488*1024+272);
            if (std::abs(int(Coat[1])-int(Coat[2]))<22) return false;
            Layout.East=Coat[1]>Coat[2];
        }
        Layout.Rows=Palace ? 20 : 14;
        Layout.Left=Palace ? 451 : 515;
        Layout.Right=Palace ? 701 : 1021;
        Layout.Low=Palace ? 941 : 1021;
        // The shadow at each overlap is narrower than a window or
        // timber stripe. Allow one texel either way for raster rounding.
        for (int I=1;I<Layout.Rows;++I)
        {
            const int Y=555+int(std::round(I*(Layout.Low-555.)/Layout.Rows))+(Palace ? -1 : 1);
            auto Green=[&](int Row)
            {
                double Sum=0;
                for (int X=int(Layout.Left);X<Layout.Right;++X) Sum+=Day.Pixels[4*(1024*Row+X)+1];
                return Sum/(Layout.Right-Layout.Left);
            };
            if (Green(Y+5)-std::min({Green(Y-1),Green(Y),Green(Y+1)})<12.) return false;
        }
        return true;
    }
    static bool ReadSheets(const KoopGeometry::View& Source,Chart& Layout,std::vector<Quad>& Caps,
                           std::vector<Quad>& Aprons)
    {
        for (Id I=0;I<Source.Indices;I+=3)
        {
            const Point First=Source.At(Source.Index(I));
            const bool bCap=Cap(First);
            const bool bField=Layout.Tile(First);
            const bool bEdge=Layout.Rows==20 ?
                (Near(First.UV[0]*1024.,515.) || Near(First.UV[0]*1024.,1021.)) &&
                (Near(First.UV[1]*1024.,355.) || Near(First.UV[1]*1024.,421.)) :
                Near(First.UV[0]*1024.,240.) && Near(First.UV[1]*1024.,722.);
            if (!bCap && !bField && !bEdge) continue;
            Quad Q;
            if (!Q.Read(Source,I))
            {
                if (bCap) return false;
                continue;
            }
            if (bCap)
            {
                for (const auto& P:Q.P) if (!Cap(P)) return false;
                Caps.push_back(Q);
            }
            else if (bField)
            {
                if (!Layout.AddStrip(Q)) return false;
            }
            else Aprons.push_back(Q);
            I+=3;
        }
        return Layout.Planks.size()>=80 && Layout.Planks.size()<=500 && Caps.size()<=6000 && Aprons.size()<=1200;
    }

    // The four rows meet along a quartic sweep. Fit its amplitude
    // at each of the five sampled heights. Keep the measured corners
    // and shared hip edges exact, including any export quantisation.
    struct Slope
    {
        std::vector<std::array<Strip,4>> Grid;
        std::vector<Quad> Trim;
        Vec Along{},Inward{};
        double Pitch=0,Run[4]{},Amplitude[5]{};
        int Laps=0;
        bool East=false;
        Vec Corner(int I,int J) const
        {
            const bool Last=I==int(Grid.size());
            const auto& S=Grid[Last ? I-1 : I][std::min(3,J)];
            return J==4 ? (Last ? S.UpR : S.UpL) : (Last ? S.R : S.L);
        }
        bool Measure()
        {
            const int N=int(Grid.size());
            Along=Unit(Ground(Delta(Corner(N,0),Corner(0,0))));
            Inward={-Along[1],Along[0],0.};
            if (Dot(Inward,Delta(Corner(0,1),Corner(0,0)))<0) Inward=Add({},Inward,-1.);
            Pitch=Length(Ground(Delta(Corner(N,0),Corner(0,0))))/(8*N);
            if (Pitch<22. || Pitch>52.) return false;
            for (int J=0;J<=4;++J)
            {
                double X=0.,H=0.,XX=0.,XH=0.;
                for (int I=0;I<=N;++I)
                {
                    const double T=Fourth(2.*I/N-1.),Z=Corner(I,J)[2];
                    X+=T;
                    H+=Z;
                    XX+=T*T;
                    XH+=T*Z;
                }
                const double B=((N+1)*XH-X*H)/((N+1)*XX-X*X);
                const double A=(H-B*X)/(N+1);
                if (B < -1. || B>145.) return false;
                for (int I=0;I<=N;++I)
                    if (std::abs(Corner(I,J)[2]-(A+B*Fourth(2.*I/N-1.)))>.6) return false;
                Amplitude[J]=B;
                if (J==4) continue;
                Run[J]=Dot(Inward,Delta(Corner(0,J+1),Corner(0,J)));
                if (Run[J]<60. || Run[J]>250.) return false;
            }
            return true;
        }
        Vec Row(double S,int J) const
        {
            const int N=int(Grid.size());
            const double X=std::clamp(S,0.,1.)*N;
            const int I=std::min(int(X),N-1);
            Vec P=Mix(Corner(I,J),Corner(I+1,J),X-I);
            const double Chord=Blend(Fourth(2.*I/N-1.),Fourth(2.*(I+1)/N-1.),X-I);
            P[2]+=Amplitude[J]*(Fourth(2.*X/N-1.)-Chord);
            return P;
        }
        Vec Profile(double S,double V) const
        {
            const int J=std::clamp(int(V*4.),0,3);
            const double T=std::clamp(V*4.-J,0.,1.);
            const Vec P=Row(S,J),Q=Row(S,J+1);
            Vec Shape=Mix(P,Q,T);
            // Quadratic fall measured along the original hip, shared
            // at the corners regardless of the number of strips.
            const double Second=J>0 ? Q[2]-2.*P[2]+Row(S,J-1)[2] : Row(S,2)[2]-2.*Q[2]+P[2];
            Shape[2]-=.5*T*(1.-T)*Second;
            return Shape;
        }
    };

    static bool Trim(const Strip& Base,const std::vector<Quad>& Aprons,Quad& Result)
    {
        for (const Quad& Q:Aprons)
        {
            for (int I=0;I<4;++I)
            {
                if (Position(Q.P[I])!=Base.L) continue;
                const int W=Position(Q.P[(I+1)%4])==Base.R ? 1 : 3;
                if (Position(Q.P[(I+W)%4])!=Base.R) continue;
                Result.FaceAt=Q.FaceAt;
                Result.P[0]=Q.P[I];
                Result.P[1]=Q.P[(I+W)%4];
                Result.P[2]=Q.P[(I+4-W)%4];
                Result.P[3]=Q.P[(I+2)%4];
                return true;
            }
        }
        return false;
    }

    // Follow the source strips from the foot of each slope. Equal 3D
    // corners distinguish matching charts from the same paint on a wall.
    static bool Register(const Chart& Layout,const std::vector<Quad>& Aprons,std::vector<Slope>& Faces)
    {
        auto Beside=[](const Strip& L,const Strip& R)
        {
            return L.Level==R.Level && L.R==R.L && L.UpR==R.UpL &&
                Dot(Ground(Delta(L.R,L.L)),Ground(Delta(R.R,R.L)))>10000.;
        };
        const auto& All=Layout.Planks;
        std::map<Id,bool> Taken;
        for (const auto& Start:All)
        {
            if (Start.Level || std::any_of(All.begin(),All.end(),[&](const Strip& L){return Beside(L,Start);})) continue;
            if (Faces.size()>=8) return false;
            Slope FaceData;
            FaceData.Laps=Layout.Rows;
            FaceData.East=Layout.East;
            const Strip* Current=&Start;
            while (Current)
            {
                if (FaceData.Grid.size()>=12) return false;
                std::array<Strip,4> Column{};
                Column[0]=*Current;
                for (int J=1;J<=3;++J)
                {
                    auto Next=std::find_if(All.begin(),All.end(),[&](const Strip& S)
                    {
                        return S.Level==J && S.L==Column[J-1].UpL && S.R==Column[J-1].UpR;
                    });
                    if (Next==All.end()) return false;
                    Column[J]=*Next;
                }
                for (const auto& S:Column) if (!Taken.emplace(S.FaceAt,true).second) return false;
                Quad Edge;
                if (!Trim(*Current,Aprons,Edge) || !Taken.emplace(Edge.FaceAt,true).second) return false;
                FaceData.Grid.push_back(Column);
                FaceData.Trim.push_back(Edge);
                const Strip* Right=nullptr;
                for (const auto& S:All) if (Beside(*Current,S))
                {
                    if (Right) return false;
                    Right=&S;
                }
                Current=Right;
            }
            if (FaceData.Grid.size()<5 || !FaceData.Measure()) return false;
            Faces.push_back(std::move(FaceData));
        }
        return Faces.size()==8 && Taken.size()*4==All.size()*5;
    }

    struct Wing
    {
        Id FaceAt;
        Vec A,B,C,D;
    };
    struct Rib
    {
        int Group=0,Level=0;
        double End=1.;
        Id First=0,Second=0;
        // Centre line and both existing shoulders at the two ends.
        Vec P[2][3]{};
    };

    static bool Align(const std::vector<Slope>& Faces,Rib& R)
    {
        const auto& A=R.P[0][1];
        const auto& B=R.P[1][1];
        const Vec Direction=Delta(B,A);
        for (int G=0;G<int(Faces.size());++G)
        {
            const Slope& F=Faces[G];
            const double Run=Dot(Direction,F.Inward);
            if (Run<.05 || std::abs(Dot(Direction,F.Along))>.5) continue;
            for (int J=0;J<=3;++J)
            {
                if (Run>F.Run[J]+.46) continue;
                const Vec Origin=F.Corner(0,J);
                const Vec Offset=Delta(A,Origin);
                if (std::abs(Dot(Offset,F.Inward))>.45) continue;
                const double Width=Dot(Delta(F.Corner(int(F.Grid.size()),J),Origin),F.Along);
                if (Width<1.) continue;
                const double S=Dot(Offset,F.Along)/Width;
                if (S < -.001 || S>1.001) continue;
                const double Lift=A[2]-F.Row(S,J)[2];
                if (Lift<7.5 || Lift>11.5) continue;
                R.Group=G;
                R.Level=J;
                R.End=(J+(Run>=F.Run[J]-.42 ? 1. : Run/F.Run[J]))*.25;
                for (auto& Row:R.P)
                    if (Dot(Delta(Row[2],Row[0]),F.Along)<0) std::swap(Row[2],Row[0]);
                return true;
            }
        }
        return false;
    }

    static bool Ribs(const std::vector<Quad>& Caps,const std::vector<Slope>& Faces,std::vector<Rib>& Output)
    {
        std::map<std::pair<Vec,Vec>,std::vector<Wing>> Adjoining;
        for (const auto& Q:Caps) for (int I=0;I<4;++I)
        {
            const Vec A=Position(Q.P[I]),B=Position(Q.P[(I+1)%4]);
            Adjoining[std::minmax(A,B)].push_back({Q.FaceAt,A,B,Position(Q.P[(I+3)%4]),Position(Q.P[(I+2)%4])});
        }
        for (const auto& Pair:Adjoining)
        {
            if (Pair.second.size()!=2) continue;
            const auto& L=Pair.second[0];
            const auto& R=Pair.second[1];
            if (L.A!=R.B || L.B!=R.A) continue;
            Rib Span{0,0,1.,L.FaceAt,R.FaceAt,{{L.C,L.A,R.D},{L.D,L.B,R.C}}};
            if (L.A[2]>L.B[2]) std::swap(Span.P[0],Span.P[1]);
            bool bFits=true;
            for (int I=0;I<2;++I)
            {
                const auto& Row=Span.P[I];
                // Some shoulders end exactly below the crest at a hip.
                const double Height=Row[1][2]-.5*(Row[0][2]+Row[2][2]);
                const double X=Length(Ground(Delta(Row[0],Row[1])));
                const double Y=Length(Ground(Delta(Row[2],Row[1])));
                if (Height<5. || Height>15.8 || X>14. || Y>14. || (X+Y<8. && I==0)) bFits=false;
            }
            if (bFits && Align(Faces,Span)) Output.push_back(Span);
        }
        return Output.size()>1000 && Output.size()<2200;
    }

    // Follow the same lap positions on the sheet and the ribs. The
    // raised lip catches a thin band of sky, the next tile tucks below.
    static double Lap(double Row)
    {
        const double T=Row-std::floor(Row);
        return .83*(Ease(0.,.03,T)-Ease(.03,1.,T));
    }
    // Thin the barrel arch, not the number of ribs or overlap lips.
    // The last arc also defines the outer rim of each end tile.
    bool Street=false;
    int Steps=32,Sections=12;
    std::vector<double> Levels(const Slope& F,double Low,double High) const
    {
        std::vector<double> Result{Low};
        for (int J=0;J<F.Laps;++J) for (double Step:{0.,.03,.14,.56})
        {
            if (Street && Step>.03) continue;
            const double V=(J+Step)/F.Laps;
            if (V>Low+.0005 && V<High-.0005) Result.push_back(V);
        }
        Result.push_back(High);
        return Result;
    }

    // Transverse distance in pitches measured at the eave. The course
    // spacing stays constant while the field narrows towards the ridge.
    static double Lane(const Slope& F,Vec P)
    {
        return Dot(Delta(P,F.Corner(0,0)),F.Along)/F.Pitch;
    }
    static double Bed(const Slope& F,Vec P,double V)
    {
        const double T=std::sin(3.141592653589793*Lane(F,P));
        return Lap(V*F.Laps)-1.32*T*T;
    }
    bool Fascia(const Slope& F,int I,bool Positive,std::vector<Point>& Points)
    {
        // The upper line meets the roof and the lower line meets the
        // original timber. Subdivide those two edges linearly so there
        // is no opening, even under the tight curve at the corners.
        const auto& Q=F.Trim[I];
        const bool Palace=F.Laps==20;
        const int Across=Steps*4;
        const int Rings=Street ? (Palace ? 9 : 6) : (Palace ? 17 : 10);
        Points.resize((Across+1)*Rings);
        const double Count=double(F.Grid.size());
        for (int K=0;K<=Across;++K)
        {
            const double U=double(K)/Across;
            const int A=std::min(Steps-1,K/4);
            const Vec Start=FieldPoint(F,(I+double(A)/Steps)/Count,0.);
            const Vec End=FieldPoint(F,(I+double(A+1)/Steps)/Count,0.);
            const Vec Top=Mix(Start,End,.25*K-A);
            const Vec Low=Mix(Position(Q.P[2]),Position(Q.P[3]),U);
            const double Height=Top[2]-Low[2];
            if (Height<6. || Height>32.) return false;
            // gwanghwamun_paint.edge draws eight half moons, each 63
            // texels wide with its light rim on a 32 texel arc.
            const double X=2.*(8.*U-std::floor(8.*U))-1.;
            // At the city gates the sides taper to a shallow point and
            // the raised lower edge follows the mould under the scroll.
            const double X2=X*X;
            const double Rim=Palace ? (1.+34.*std::sqrt(1.-.94*X*X))/66. :
                .60*(.96-.215*std::abs(X)-.35*X2-.135*X2*X2*X2*X2);
            const double Depth=std::min(1.,Height/21.)*Ease(0.,.18,std::min(I+U,Count-I-U));
            const double Arc=Depth*(1.-.94*Ease(.31,.68,std::abs(X)));
            const double Y[17]={0.,.12*Rim,.38*Rim,.67*Rim,.81*Rim,.89*Rim,.94*Rim,Rim,Rim+.036,
                                .61,.65,.69,.758,.824,.87,.917,1.};
            const double Edge[9]={0.,1.03,1.26,1.28,1.26,1.67,1.62,1.26,0.};
            constexpr int Mould[]={0,1,3,5,8,10,12,14,16};
            for (int Row=0;Row<Rings;++Row)
            {
                const int J=Street ? Mould[Row] : Row;
                const double V=Row==Rings-1 ? 1. : Y[J];
                double Relief=J<9 ? Arc*Edge[J] : 0.;
                if (Palace && J>=9)
                {
                    // Retain the little painted rosette on the bracket.
                    const double T=(66.*V-50.)/8.;
                    const double R=std::sqrt(15.5*X*X+T*T);
                    Relief=Depth*(.94*(1.-Ease(.84,1.12,R))+.31*(1.-Ease(.20,.68,R)));
                }
                const Vec P=Add(Mix(Top,Low,V),F.Inward,-Relief);
                auto UV=[&](int C)
                {
                    return Blend(Blend(Q.P[0].UV[C],Q.P[1].UV[C],U),Blend(Q.P[2].UV[C],Q.P[3].UV[C],U),V);
                };
                // The first chart stays within the original solid
                // swatch. Orient both charts to the outside, so the
                // die reads the same way on either side of the roof.
                const double Along=Positive ? 1.-U : U;
                Points[Row*(Across+1)+K]=Palace ? AtPoint(Q.P[0],P,UV(0),UV(1),0.,0.) :
                    AtPoint(Q.P[0],P,(236.+8.*Along)/1024.,(718.+8.*V)/1024.,
                            (F.East ? -26. : -12.)+8.*Along,V+4.*(I%7));
            }
        }
        return Grid(Across+1,Rings,Points,!Positive);
    }

    static Vec FieldPoint(const Slope& F,double U,double V)
    {
        Vec P=F.Profile(U,V);
        // Fade the trough at the two plastered hip seams. Both roof
        // planes use the very same edge, even at the narrow upper tip.
        const double Side=std::min(U,1.-U)*F.Grid.size()*8.;
        const double Fade=Ease(0.,.5,Side)*Ease(0.,.03,1.-V);
        P[2]+=Fade*Bed(F,P,V);
        return P;
    }
    bool Field(const Slope& F)
    {
        const bool Positive=Cross(F.Along,F.Inward)[2]>0.;
        const double Count=double(F.Grid.size());
        std::vector<Point> Points;
        for (int I=0;I<int(F.Grid.size());++I)
        {
            for (int J=0;J<4;++J)
            {
                const auto& Tile=F.Grid[I][J];
                const auto Lines=Levels(F,J*.25,(J+1)*.25);
                Points.clear();
                for (double V:Lines) for (int K=0;K<=Steps;++K)
                {
                    const double X=double(K)/Steps;
                    const Vec P=FieldPoint(F,(I+X)/Count,V);
                    const double S=Blend(Tile.Start.UV[0],Tile.End.UV[0],X);
                    const double T=Blend(Tile.Start.UV[1],Tile.End.UV[1],4.*V-J);
                    Points.push_back(AtPoint(Tile.Start,P,S,T,2.+Lane(F,P),V*F.Laps));
                }
                if (!Grid(Steps+1,int(Lines.size()),Points,Positive,Tile.UpL==Tile.UpR)) return false;
            }
            if (!Fascia(F,I,Positive,Points)) return false;
        }
        return true;
    }
    // Close the eave against its own fascia. The upper half of the
    // end tile shares every point with the first arch. The lower half
    // follows the local slope of the fascia, above the painted wood.
    bool RoundEnd(const Slope& F,const std::vector<Point>& ArcPoints)
    {
        const Vec A=Position(ArcPoints[0]),B=Position(ArcPoints[Sections]);
        const Vec O=Mix(A,B,.5);
        const double Span=Dot(Delta(B,A),F.Along);
        if (Span<16. || Span>28.) return false;
        const bool City=F.Laps==14;
        const bool Forward=Cross(F.Along,F.Inward)[2]<0.;
        const int W=Sections*2+1;
        // Keep a constant four-unit gap between lanes in the weather
        // chart. This is local to the geometry even after world rebasing.
        const double Band=4.*(int(std::round(Lane(F,O)))%7);
        constexpr double Ring[][2]={{1.,0.},{.98,.94},{.90,1.32},{.81,1.19},{.74,.67},{.62,.59},{0.,.84}};
        std::vector<Point> Disk;
        for (const auto& Row:Ring) for (int I=0;I<W;++I)
        {
            if (Street && (Row[0]==.98 || Row[0]==.81 || Row[0]==.62)) continue;
            Vec P=Position(ArcPoints[std::min(I,W-1-I)]);
            const double Along=Dot(Delta(P,A),F.Along)/Span;
            const double Line=Blend(A[2],B[2],Along);
            if (I>Sections && I<W-1) P[2]=2.*Line-P[2];
            const double X=Row[0]*(2.*Along-1.);
            const double Y=Row[0]*(P[2]-Line)*.1;
            if (City && I>Sections && I<W-1)
            {
                // The point hangs below the round shoulder. Neither
                // endpoint nor the shared upper arch moves.
                P[2]-=1.83*(1.-std::abs(2.*Along-1.));
            }
            const Vec Pos=Add(Mix(O,P,Row[0]),F.Inward,-Row[1]*(City ? 1.43 : 1.));
            const double U=Forward ? X : -X;
            Disk.push_back(City ?
                AtPoint(ArcPoints[0],Pos,(144.+4.*U)/1024.,(750.-4.*Y)/1024.,(F.East ? -16. : -2.)+U,Band-Y) :
                AtPoint(ArcPoints[0],Pos,(144.+4.*X)/1024.,(750.-4.*Y)/1024.,256.+X,Y));
        }
        return Grid(W,int(Disk.size())/W,Disk,Forward,true);
    }
    // Measure each span at both ends. The last pair of shoulders can
    // be clipped by a diagonal crest, or converge at the upper point.
    bool Arc(const Slope& F,const Rib& R,const Point& Source,std::vector<Point>& Points,bool& Tip) const
    {
        const double Start=.25*R.Level;
        if (R.End<=Start || R.End>Start+.25) return false;
        auto Distance=[&](double V,Vec P)
        {
            const Vec Origin=F.Profile(0.,V);
            const double Width=Dot(Delta(F.Profile(1.,V),Origin),F.Along);
            return Width>.01 ? std::clamp(Dot(Delta(P,Origin),F.Along)/Width,0.,1.) : .5;
        };
        double Lift[2]{};
        for (int J=0;J<2;++J)
        {
            const Vec A=R.P[J][1];
            const double V=J ? R.End : Start;
            const Vec Centre=F.Profile(Distance(V,A),V);
            Lift[J]=A[2]-Centre[2];
            if (Length(Ground(Delta(A,Centre)))>.6 || Lift[J]<7.5 || Lift[J]>11.5) return false;
        }
        Tip=Length(Ground(Delta(R.P[1][2],R.P[1][0])))<.1;
        for (double V:Levels(F,Start,R.End))
        {
            if (R.Level && V==Start) continue;
            const double T=(V-Start)/(R.End-Start);
            const double Rise=Blend(Lift[0],Lift[1],T);
            auto Track=[&](int I){return Distance(V,Mix(R.P[0][I],R.P[1][I],T));};
            const double Centre=Track(1),Left=std::min(Centre,Track(0)),Right=std::max(Centre,Track(2));
            const double Course=Lane(F,F.Profile(Centre,V));
            for (int I=0;I<=Sections;++I)
            {
                const double X=2.*I/Sections-1.;
                const double Angle=X*1.5707963267948966;
                const double S=Blend(Centre,I<Sections/2 ? Left : Right,std::abs(std::sin(Angle)));
                Vec P=FieldPoint(F,S,V);
                P[2]+=(Rise+.46)*std::cos(Angle)-.46;
                // Keep UV0 in the original solid-colour swatch. UV1
                // follows the continuous run across all four spans.
                Points.push_back(AtPoint(Source,P,(144.+4.*X)/1024.,(754.-8.*V)/1024.,
                                         128.+Course+.31*X,V*F.Laps));
            }
        }
        return true;
    }

    bool Barrels(const KoopGeometry::View& Source,const std::vector<Slope>& Faces,const std::vector<Rib>& Runs)
    {
        std::map<std::pair<int,Vec>,const Rib*> Next;
        for (const auto& R:Runs) if (!Next.emplace(std::make_pair(R.Group,R.P[0][1]),&R).second) return false;
        std::vector<int> Count(Faces.size());
        std::size_t Spans=0;
        std::vector<Point> Points;
        for (const auto& R:Runs) if (!R.Level)
        {
            const Slope& F=Faces[R.Group];
            ++Count[R.Group];
            const Rib* AtRib=&R;
            Points.clear();
            bool Tip=false;
            for (int J=0;;++J)
            {
                if (J>=4 || AtRib->Level!=J || ++Spans>Runs.size()) return false;
                if (!Arc(F,*AtRib,Source.At(Source.Index(AtRib->First)),Points,Tip)) return false;
                const auto It=Next.find({R.Group,AtRib->P[1][1]});
                if (It==Next.end()) break;
                if (Tip || AtRib->End!=(J+1)*.25) return false;
                AtRib=It->second;
            }
            const int H=int(Points.size())/(Sections+1);
            const bool Positive=Cross(F.Along,F.Inward)[2]>0.;
            if (!Grid(Sections+1,H,Points,Positive,Tip) || !RoundEnd(F,Points)) return false;
        }
        for (int G=0;G<int(Faces.size());++G)
            if (Count[G]!=8*int(Faces[G].Grid.size())-1) return false;
        return Spans==Runs.size();
    }
    bool Replace(const KoopGeometry::View& Source,const std::vector<Slope>& Faces,const std::vector<Rib>& Runs)
    {
        // Remove only recognised faces. Keep ornament, lime ridges,
        // rafters, figures and wall tiles from this very same part.
        std::vector<unsigned char> Taken(Source.Indices/3);
        auto Pair=[&](Id Start)
        {
            const auto I=Start/3;
            if (Start%3 || I+1>=Taken.size() || Taken[I] || Taken[I+1]) return false;
            Taken[I]=Taken[I+1]=1;
            return true;
        };
        for (const auto& F:Faces)
        {
            for (const auto& Column:F.Grid) for (const auto& S:Column) if (!Pair(S.FaceAt)) return false;
            for (const auto& Q:F.Trim) if (!Pair(Q.FaceAt)) return false;
        }
        for (const auto& R:Runs) if (!Pair(R.First) || !Pair(R.Second)) return false;
        Retain(Source,Taken);
        for (const auto& F:Faces) if (!Field(F)) return false;
        return Barrels(Source,Faces,Runs);
    }

public:
    bool Form(const KoopGeometry::View& Source,const KoopTexture::View& Day,bool Compact=false)
    {
        *this=Roof{};
        Street=Compact;
        if (Street) {Steps=16; Sections=6;}
        Chart Layout;
        std::vector<Quad> Caps,Aprons;
        std::vector<Slope> Faces;
        std::vector<Rib> Runs;
        if (!ReadChart(Source,Day,Layout) || !ReadSheets(Source,Layout,Caps,Aprons) ||
            !Register(Layout,Aprons,Faces) || !Ribs(Caps,Faces,Runs)) return false;
        if (Replace(Source,Faces,Runs)) return true;
        *this=Roof{};
        return false;
    }
};
}
