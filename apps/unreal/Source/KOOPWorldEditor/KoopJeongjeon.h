#pragma once
#include "KoopGateRelief.h"

// Discover the original connected pieces in the quantized web GLB. A
// component may share colour and position with its neighbour, never IDs.
namespace KoopJeongjeon
{
using Id=KoopGate::Id;
using Vec=KoopGate::Vec;
using Point=KoopGate::Point;
using View=KoopGeometry::View;
inline constexpr double Turn=6.2831853071795864769;

struct Part
{
    std::vector<Id> Points,Faces;
};

inline std::vector<Part> Pieces(const View& Source)
{
    std::vector<Id> Parent(Source.Vertices);
    for (Id I=0;I<Source.Vertices;++I) Parent[I]=I;
    auto Root=[&](Id K)
    {
        while (K!=Parent[K])
        {
            Parent[K]=Parent[Parent[K]];
            K=Parent[K];
        }
        return K;
    };
    for (Id T=0;T<Source.Indices;T+=3)
    {
        const Id A=Root(Source.Index(T));
        for (Id I=1;I<3;++I) Parent[Root(Source.Index(T+I))]=A;
    }
    std::vector<Id> Index(Source.Vertices,~Id(0));
    std::vector<Part> Result;
    for (Id I=0;I<Source.Vertices;++I)
    {
        auto& Slot=Index[Root(I)];
        if (Slot==~Id(0))
        {
            Slot=Id(Result.size());
            Result.emplace_back();
        }
        Result[Slot].Points.push_back(I);
    }
    for (Id T=0;T<Source.Indices;T+=3)
        Result[Index[Root(Source.Index(T))]].Faces.push_back(T);
    return Result;
}

struct Profile
{
    double X=0.,Y=0.;
    double Height[4]{},Radius[4]{},Slope[4]{};
    Point Paint[4][12]{};

    bool Read(const View& Source,const Part& Piece)
    {
        *this=Profile{};
        if (Piece.Points.size()!=48 || Piece.Faces.size()!=72) return false;
        auto Keys=Piece.Points;
        std::sort(Keys.begin(),Keys.end(),[&](Id A,Id B){return Source.At(A).P[2]<Source.At(B).P[2];});
        for (Id I:Keys)
        {
            const auto V=Source.At(I);
            X+=V.P[0]/48.;
            Y+=V.P[1]/48.;
        }
        for (int J=0;J<4;++J)
        {
            unsigned Mask=0;
            const auto Lo=Source.At(Keys[12*J]).P[2],Hi=Source.At(Keys[12*J+11]).P[2];
            if (Hi-Lo>1.5 || (J && Lo-Height[J-1]<90.)) return false;
            for (int I=0;I<12;++I)
            {
                const auto V=Source.At(Keys[J*12+I]);
                const double A=V.P[0]-X,B=V.P[1]-Y,R=std::hypot(A,B);
                if (R<25. || R>36. || V.N[0]*A+V.N[1]*B<.97*R) return false;
                const int Slot=(int(std::round(12.*std::atan2(B,A)/Turn))+12)%12;
                Paint[J][Slot]=V;
                Mask|=1u<<Slot;
                Radius[J]+=R/12.;
                Height[J]+=V.P[2]/12.;
            }
            if (Mask!=4095) return false;
        }
        if (std::abs(Height[0]-228.)>1. || std::abs(Height[3]-613.)>1. ||
            Radius[1]<=Radius[0] || Radius[0]<=Radius[2] || Radius[2]<=Radius[3]) return false;
        // C1 monotone cubics preserve the lower-third maximum without a
        // bulge above the original collar. Fit both colonnades separately.
        double Secant[3];
        for (int I=0;I<3;++I) Secant[I]=(Radius[I+1]-Radius[I])/(Height[I+1]-Height[I]);
        Slope[0]=Secant[0];
        Slope[1]=0.;
        Slope[2]=2.*Secant[1]*Secant[2]/(Secant[1]+Secant[2]);
        Slope[3]=Secant[2];
        return true;
    }

    double Evaluate(int J,double T) const
    {
        const double D=Height[J+1]-Height[J];
        const double A=Radius[J],B=Radius[J+1];
        return A+(B-A)*T*T*(3.-2.*T)+D*T*(1.-T)*((1.-T)*Slope[J]-T*Slope[J+1]);
    }

    Point Dye(int J,double T,double U) const
    {
        const double Edge=12.*U;
        const int L=int(Edge)%12,R=(L+1)%12;
        const double Mix=Edge-int(Edge);
        Point V=Paint[J][L];
        for (int K=0;K<4;++K)
        {
            auto At=[&](int H){return (1.-Mix)*Paint[H][L].Colour[K]+Mix*Paint[H][R].Colour[K];};
            V.Colour[K]=float((1.-T)*At(J)+T*At(J+1));
        }
        return V;
    }
};

class Timber : public KoopGate::Surface
{
    bool Compact=false;
    void Column(const Profile& Fit)
    {
        using namespace KoopGate;
        const int N=Compact ? 36 : 144,Rows=Compact ? 4 : 16;
        const double Phase=Fit.X*.083+Fit.Y*.051;
        struct Row {int Band; double T,Z,R;};
        std::vector<Row> Grid;
        for (int J=0;J<3;++J)
        {
            const double D=Fit.Height[J+1]-Fit.Height[J];
            auto Append=[&](double T,double Round=0.)
            {
                Grid.push_back({J,T,Fit.Height[J]+T*D,Fit.Evaluate(J,T)-Round});
            };
            Append(0.,J ? 0. : .35);
            if (!J)
            {
                if (!Compact) Append(.13/D,.10);
                Append(.48/D);
            }
            for (int K=1;K<Rows;++K) Append(double(K)/Rows);
            if (J==2)
            {
                Append(1.-.48/D);
                if (!Compact) Append(1.-.13/D,.10);
                Append(1.,.35);
            }
        }
        auto RadiusAt=[&](const Row& Ring,double A)
        {
            // Shallow longitudinal facets left by dressing the log. Keep
            // the contact circles and the far profile independent of light.
            if (Compact) return Ring.R;
            const double Z=Ring.Z-Fit.Height[0];
            const double Weight=Ease(0.,8.,std::min(Z,Fit.Height[3]-Ring.Z));
            return Ring.R+Weight*(.037*std::sin(13.*A+.18*std::sin(Phase+.046*Z))+
                                  .026*std::sin(32.*A+Phase+.006*Z));
        };
        for (int J=0;J<int(Grid.size());++J)
        {
            const auto& Ring=Grid[J];
            const auto& Below=Grid[J>0 ? J-1 : J];
            const auto& Above=Grid[J+1<int(Grid.size()) ? J+1 : J];
            for (int I=0;I<=N;++I)
            {
                const double U=double(I)/N,A=(I==N ? 0. : U*Turn);
                const double R=RadiusAt(Ring,A),C=std::cos(A),S=std::sin(A);
                const double Dr=(RadiusAt(Ring,A+.001)-RadiusAt(Ring,A-.001))/(.002*R);
                const double Dz=(RadiusAt(Above,A)-RadiusAt(Below,A))/(Above.Z-Below.Z);
                const auto NormalAt=Unit({C+S*Dr,S-C*Dr,-Dz});
                auto V=Fit.Dye(Ring.Band,Ring.T,U);
                V.P[0]=float(Fit.X+R*C);
                V.P[1]=float(Fit.Y+R*S);
                V.P[2]=float(Ring.Z);
                for (int K=0;K<3;++K) V.N[K]=float(NormalAt[K]);
                V.UV[0]=float(U);
                V.UV[1]=float((Ring.Z-Fit.Height[0])*.01);
                V.Tags[0]=1.f;
                V.Tags[1]=float(Phase);
                const Id B=Place(V);
                if (J && I)
                {
                    const Id A0=B-N-2;
                    Face(A0,B-1,A0+1);
                    Face(A0+1,B-1,B);
                }
            }
        }
        ++Columns;
    }
#include "KoopJeongjeonDoors.inl"
#include "KoopJeongjeonBlinds.inl"
public:
    Id Columns=0,Doors=0,Studs=0,Blinds=0,Bindings=0,Loops=0,OriginalEnd=0;
    bool Form(const View& Source,bool Street=false)
    {
        *this=Timber{};
        Compact=Street;
        if (Source.Vertices<1920 || Source.Vertices>200000 || Source.Indices>1200000) return false;
        std::vector<Id> Map(Source.Vertices);
        for (const auto& Piece:Pieces(Source))
        {
            if (Piece.Points.size()==48 && Piece.Faces.size()==72)
            {
                Profile Fit;
                if (Columns>=40 || !Fit.Read(Source,Piece)) return false;
                Column(Fit);
                continue;
            }
            Plank Leaf;
            if (Leaf.Read(Source,Piece))
            {
                Boards.push_back(Leaf);
                continue;
            }
            Half Iron;
            if (Iron.Read(Source,Piece))
            {
                (Iron.Tip.P[2]>Iron.L.P[2] ? Upper : Lower).push_back(Iron);
                continue;
            }
            Shade Layer;
            const int Role=Layer.Read(Source,Piece);
            if (Role>=0)
            {
                Shades[Role].push_back(Layer);
                continue;
            }
            for (Id I:Piece.Points) Map[I]=Place(Source.At(I));
            for (Id T:Piece.Faces)
            {
                const Id A=Source.Index(T),B=Source.Index(T+1),C=Source.Index(T+2);
                if (A>=Source.Vertices || B>=Source.Vertices || C>=Source.Vertices) return false;
                Face(Map[A],Map[B],Map[C]);
            }
        }
        OriginalEnd=Vertices;
        return Columns==40 && Assemble() && AssembleBlinds();
    }
};
}
