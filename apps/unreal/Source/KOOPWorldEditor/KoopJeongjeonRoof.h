#pragma once
#include "KoopShrinePieces.h"
#include "KoopTileLap.h"

// gen_hero_jongmyo.py / build_corrugated_slope. Coordinates in cm.
// Resolve each of the two long and four transverse faces independently.
// The original ridge, verge pieces and soffits keep the artist's vertices.
namespace KoopJeongjeon
{
struct Pitch
{
    int Axis=0,Count=0,Rows=0;
    bool Wing=false;
    std::vector<Point> Guide,Fascia;
    double Station[6]{};

    const Point& At(int U,int T) const {return Guide[U*Rows+T];}
    int Bays() const {return (Count-1)/2;}
    int Runs() const {return Wing ? 2*Bays()-1 : 3*Bays();}

    bool Read(const View& Source,const Part& Sheet)
    {
        using namespace KoopGate;
        Wing=Sheet.Points.size()==185;
        Axis=Wing ? 0 : 1;
        Count=Wing ? 37 : 225;
        Rows=Wing ? 5 : 6;
        if (Sheet.Points.size()!=Id(Count*Rows) || Sheet.Faces.size()!=Id(2*(Count-1)*(Rows-1))) return false;
        for (Id I:Sheet.Points) Guide.push_back(Source.At(I));
        std::sort(Guide.begin(),Guide.end(),[&](const Point& A,const Point& B){return A.P[Axis]<B.P[Axis];});
        for (int I=0;I<Count;++I)
        {
            auto Start=Guide.begin()+I*Rows;
            if ((Start+Rows-1)->P[Axis]-Start->P[Axis]>1.5f) return false;
            std::sort(Start,Start+Rows,[](const Point& A,const Point& B){return A.P[2]<B.P[2];});
            for (int J=0;J<Rows;++J)
            {
                const Point& V=At(I,J);
                if (V.N[2]<.61f) return false;
                // Export quantization can move adjacent guides in opposite
                // directions. Check the whole span and each local spacing.
                const double Span=Wing ? 1110. : 10140.;
                if (I==Count-1 && std::abs(V.P[Axis]-At(0,J).P[Axis]-Span)>2.1) return false;
                if (I && std::abs(V.P[Axis]-At(I-1,J).P[Axis]-Span/(Count-1))>2.1) return false;
                if (I && std::abs(V.P[1-Axis]-At(0,J).P[1-Axis])>1.5f) return false;
                if (J)
                {
                    const auto D=Delta(Position(V),Position(At(I,J-1)));
                    if (D[2]<12. || std::abs(std::abs(D[1-Axis])-(Wing ? 116.25 : 198.))>1.6) return false;
                    Station[J]+=Length(D)/Count;
                }
            }
        }
        for (int J=1;J<Rows;++J) Station[J]+=Station[J-1];
        for (int I=1;I<Count;I+=2) for (int J=0;J<Rows;++J)
        {
            const double Lift=At(I,J).P[2]-.5*(At(I-1,J).P[2]+At(I+1,J).P[2]);
            if (Lift<7.6 || Lift>11.3) return false;
        }
        return true;
    }

    bool Match(const View& Source,const Part& Edge)
    {
        using namespace KoopGate;
        if (Edge.Points.size()!=Id(Count*2) || Edge.Faces.size()!=Id(2*(Count-1))) return false;
        std::vector<Point> Test;
        for (Id I:Edge.Points) Test.push_back(Source.At(I));
        std::sort(Test.begin(),Test.end(),[&](const Point& A,const Point& B){return A.P[Axis]<B.P[Axis];});
        for (int I=0;I<Count;++I)
        {
            auto& Bottom=Test[I*2];
            auto& Top=Test[I*2+1];
            if (Bottom.P[2]>Top.P[2]) std::swap(Bottom,Top);
            if (Length(Delta(Position(Top),Position(At(I,0))))>1.6 ||
                std::abs(Bottom.P[Axis]-Top.P[Axis])>1.5 || Bottom.P[2]+10.>Top.P[2]) return false;
        }
        Fascia=std::move(Test);
        return true;
    }

    static Point Mix(Point A,const Point& B,double U)
    {
        for (int K=0;K<3;++K)
        {
            A.P[K]+=float(U)*(B.P[K]-A.P[K]);
            A.Colour[K]+=float(U)*(B.Colour[K]-A.Colour[K]);
        }
        return A;
    }

    // Interpolate the web courses along the measured arc. Limit the
    // height slope at each station to avoid rounding through a guide.
    Point Trace(int I,double Distance) const
    {
        int J=0;
        while (J+2<Rows && Station[J+1]<Distance) ++J;
        const double D=Station[J+1]-Station[J];
        const double T=std::clamp((Distance-Station[J])/D,0.,1.);
        const auto& A=At(I,J);
        const auto& B=At(I,J+1);
        auto Rate=[&](int L){return (At(I,L+1).P[2]-At(I,L).P[2])/(Station[L+1]-Station[L]);};
        auto Slope=[&](int L)
        {
            if (!L) return Rate(0)*.33;
            if (L==Rows-1) return Rate(L-1);
            const double U=Rate(L-1),V=Rate(L);
            return 2.*U*V/(U+V);
        };
        Point Q=Mix(A,B,T);
        Q.P[2]=float(A.P[2]+(B.P[2]-A.P[2])*T*T*(3.-2.*T)+D*T*(1.-T)*((1.-T)*Slope(J)-T*Slope(J+1)));
        return Q;
    }

    struct Slice {double U,Lift,Tile;};
    std::vector<Slice> Sections(bool Compact) const
    {
        std::vector<Slice> Result{{0.,0.,0.}};
        for (int I=0;I<Runs();++I)
        {
            // Preserve the old crest stations. A 90 cm interval fits
            // three runs. Wing intervals are narrower and fit just two.
            const double Centre=Wing ? I+1. : (2.*I+1.)/3.;
            const double Width=Wing ? .5 : 1./3.;
            for (int Side:{-1,1})
            {
                const double Edge=(I==0 && Side<0) ? 0. :
                    (I==Runs()-1 && Side>0) ? Count-1. : Centre+Side*Width;
                const double Span=std::abs(Edge-Centre);
                const double Radius=Wing ? .212 : .189;
                auto Push=[&](double Offset,double H)
                {
                    Result.push_back({Centre+Side*Offset,H,I+.5+.5*Side*Offset/Span});
                };
                if (Compact)
                {
                    Push(Radius,.181);
                    if (Side<0) Push(0.,1.);
                }
                else
                {
                    // A concave pan meets the raised barrel at a small seam.
                    const int First=Side<0 ? 0 : 7;
                    for (int K=0;K<=7;++K)
                    {
                        const int J=First-Side*K;
                        if (J==0) Push((Radius+Span)*.5,.024);
                        else if (J==1) Push(Radius+.021,.114);
                        else if (J==2) Push(Radius,.086);
                        else if (J<7)
                        {
                            const double A=.25*Turn*((J-2)*.2);
                            Push(Radius*std::cos(A),.086+.914*std::sin(A));
                        }
                        else if (Side<0) Push(0.,1.);
                    }
                }
                if (Side>0) Push(Span,0.);
            }
        }
        return Result;
    }

    Point TileAt(const std::vector<Point>& Row,const Slice& S,double Course,double Rise,bool Contact) const
    {
        const int Start=std::min(int(S.U),Count-2);
        const int Even=std::min((int(S.U)/2)*2,Count-3);
        const double Sample=std::clamp(S.U,1.,Count-2.);
        const int Odd=std::min((int(Sample-1.)/2)*2+1,Count-4);
        const double Blend=.5*(Sample-Odd);
        const Point Base=Mix(Row[Even],Row[Even+2],(S.U-Even)*.5);
        auto Height=[&](int I){return Row[I].P[2]-.5*(Row[I-1].P[2]+Row[I+1].P[2]);};
        const double Crown=(1.-Blend)*Height(Odd)+Blend*Height(Odd+2);
        Point V=Mix(Base,Mix(Row[Odd],Row[Odd+2],Blend),S.Lift);
        const auto Plan=Mix(Row[Start],Row[Start+1],S.U-Start);
        V.P[0]=Plan.P[0];
        V.P[1]=Plan.P[1];
        // Add thickness radially too. The upper course sleeves over the
        // narrower end of the lower barrel and still touches both pans.
        const double Ridge=Turn*(S.Tile-.5);
        V.P[Axis]+=float(.64*Rise*std::sin(Ridge));
        V.P[2]=float(Base.P[2]+Crown*S.Lift+Rise*(1.04+.58*S.Lift));
        if (Contact)
        {
            // Strip of contact shade where the new course bears on this
            // clay. Preserve the original eave paint and ridge stations.
            for (int K=0;K<3;++K) V.Colour[K]*=.72f;
        }
        V.UV[0]=float(S.Tile);
        V.UV[1]=float(Course);
        V.Tags[0]=1.f;
        V.Tags[1]=float(S.Lift);
        return V;
    }
};

class Roof : public KoopGate::Surface
{
    using Strip=std::vector<Point>;
    void Cell(Id A,Id B,Id C,Id D,bool Flip)
    {
        if (Flip) std::swap(B,C);
        Face(A,C,B);
        Face(B,C,D);
    }
    void Skin(const Pitch& F,bool Street)
    {
        using namespace KoopGate;
        const auto Samples=F.Sections(Street);
        const double Extent=F.Station[F.Rows-1];
        const int Courses=int(std::round(Extent/33.));
        std::vector<double> Stations;
        // The street profile carries every original web station. Only
        // the near mesh gets a raised lap and a short upper bevel.
        if (Street)
        {
            for (int J=0;J<F.Rows-1;++J) for (int I=0;I<2;++I)
                Stations.push_back((F.Station[J]+(F.Station[J+1]-F.Station[J])*.5*I)*Courses/Extent);
        }
        else for (int J=0;J<Courses;++J) for (double T:{0.,.03,.086,.52}) Stations.push_back(J+T);
        Stations.push_back(Courses);
        const Id Width=Id(Samples.size());
        Strip Line(F.Count),Prev(Width),Here(Width),Next(Width);
        auto Bake=[&](Strip& Result,double Course)
        {
            const bool Contact=!Street && Course>0. && Course<Courses && Course==std::floor(Course);
            const double H=Street ? 0. : KoopGiwa::Lap(Course);
            for (int I=0;I<F.Count;++I) Line[I]=F.Trace(I,Course*Extent/Courses);
            for (Id I=0;I<Width;++I) Result[I]=F.TileAt(Line,Samples[I],Course,H,Contact);
        };
        Bake(Here,0.);
        Prev=Here;
        Bake(Next,Stations[1]);
        // Equal angular weight on the short lip and its longer neighbour.
        // A length-weighted tangent can point behind the seam.
        auto Slope=[](const Point& A,const Point& B,const Point& C)
        {
            return Add(Unit(Delta(Position(B),Position(A))),Unit(Delta(Position(C),Position(B))));
        };
        auto Direction=[&](Id K){return Slope(Prev[K],Here[K],Next[K]);};
        const auto Ahead=Direction(0);
        const bool Flip=Cross(Delta(Position(Here.back()),Position(Here.front())),Ahead)[2]<0.;
        const Id Start=Vertices;
        for (Id J=0;J<Stations.size();++J)
        {
            for (Id I=0;I<Width;++I)
            {
                const auto Along=Slope(Here[I ? I-1 : 0],Here[I],Here[std::min(I+1,Width-1)]);
                const auto Up=Unit(Cross(Along,Direction(I)));
                auto& V=Here[I];
                for (int K=0;K<3;++K) V.N[K]=float(Flip ? -Up[K] : Up[K]);
                const Id B=Place(V);
                if (J && I) Cell(B-Width-1,B-Width,B-1,B,Flip);
            }
            Prev.swap(Here);
            Here.swap(Next);
            if (J+2<Stations.size()) Bake(Next,Stations[J+2]);
            else Next=Here;
        }
        // Match the old lower trim and reuse the exact new upper rim.
        // Split the normals at the hard arris facing the street.
        for (Id I=0;I<Width;++I)
        {
            const auto& S=Samples[I];
            const int K=std::min(F.Count-2,int(S.U));
            const auto& Lip=F.Fascia[2*K];
            Point A=Pitch::Mix(Lip,F.Fascia[2*K+2],S.U-K);
            Point B=At(Start+I);
            for (int J=0;J<3;++J) B.N[J]=A.N[J]=Lip.N[J];
            A.Tags[0]=B.Tags[0]=2.f;
            A.Tags[1]=B.Tags[1];
            A.UV[0]=B.UV[0];
            A.UV[1]=-.01f*(B.P[2]-A.P[2]);
            const Id Bottom=Place(A);
            Place(B);
            if (I)
            {
                const auto N=Cross(Delta(Position(A),Position(At(Bottom-2))),Delta(Position(B),Position(A)));
                Cell(Bottom-2,Bottom,Bottom-1,Bottom+1,Dot(N,Normal(A))<0.);
            }
        }
        ++Sheets;
        Guides+=F.Bays();
        Channels+=F.Runs();
        Covers+=F.Runs()*Courses;
    }
#include "KoopJeongjeonEaves.inl"
public:
    Id Discs=0,Aprons=0,Sheets=0,Guides=0,Channels=0,Covers=0,OriginalEnd=0;
    bool Form(const View& Input,bool Street=false)
    {
        *this=Roof{};
        if (Input.Vertices<8000 || Input.Vertices>200000 || Input.Indices>1200000) return false;
        const auto Groups=Pieces(Input);
        std::vector<Pitch> Slopes;
        std::vector<const Part*> Edges;
        std::vector<Id> Original(Input.Vertices);
        for (const auto& Piece:Groups)
        {
            const auto N=Piece.Points.size();
            if (N==1350 || N==185)
            {
                if (Slopes.size()>=6) return false;
                Slopes.emplace_back();
                if (!Slopes.back().Read(Input,Piece)) return false;
            }
            else if (N==13)
            {
                if (Ends.size()>=296) return false;
                Ends.emplace_back();
                if (!Ends.back().Read(Input,Piece)) return false;
            }
            else if (N==450 || N==74) Edges.push_back(&Piece);
            else
            {
                for (Id I:Piece.Points) Original[I]=Place(Input.At(I));
                for (Id T:Piece.Faces)
                {
                    const Id A=Input.Index(T),B=Input.Index(T+1),C=Input.Index(T+2);
                    if (A>=Input.Vertices || B>=Input.Vertices || C>=Input.Vertices) return false;
                    Face(Original[A],Original[B],Original[C]);
                }
            }
        }
        if (Slopes.size()!=6 || Edges.size()!=6 || Ends.size()!=296) return false;
        OriginalEnd=Vertices;
        for (auto& F:Slopes)
        {
            const auto It=std::find_if(Edges.begin(),Edges.end(),[&](const Part* Edge){return F.Match(Input,*Edge);});
            if (It==Edges.end()) return false;
            Edges.erase(It);
            Skin(F,Street);
            if (!EndTiles(F,Street)) return false;
        }
        return Guides==296 && Discs==Channels && Aprons+Sheets==Channels;
    }
};
}
