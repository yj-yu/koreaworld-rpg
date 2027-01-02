#pragma once

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <initializer_list>
#include <vector>

// One reusable impression for the two city gates. The upper half holds
// the curved apron. The lower half holds the small spread wings at the
// south gate. Pen widths and micro-relief are artistic estimates.
namespace KoopTilePress
{
inline constexpr int Size=512;
inline constexpr int Bytes=4*Size*Size;

class Die
{
    struct Tip { double X,Y,Radius; };
    std::vector<float> Heights=std::vector<float>(Size*Size);

    static double Ramp(double X)
    {
        X=std::clamp(X,0.,1.);
        return X*X*(3.-2.*X);
    }
    void Touch(Tip P,double Rise)
    {
        const double R=P.Radius+.4;
        for (int Y=std::max(0,int(P.Y-R));Y<Size && Y<=P.Y+R;++Y)
            for (int X=std::max(0,int(P.X-R));X<Size && X<=P.X+R;++X)
            {
                const double U=X+.5-P.X,V=Y+.5-P.Y;
                const double A=1.-(U*U+V*V)/(R*R);
                if (A<=0.) continue;
                float& H=Heights[Y*Size+X];
                H=std::max(H,float(Rise*A*A*(2.-A)));
            }
    }

    // A round tool follows a chain of cubic curves. Taper the ends and
    // round the shoulder of each stroke before filtering its slopes.
    void Line(double H,std::initializer_list<Tip> Path,bool Flip=false)
    {
        auto I=Path.begin();
        if (I==Path.end() || (Path.size()-1)%3) return;
        Tip A=*I++;
        while (I!=Path.end())
        {
            const Tip B=*I++,C=*I++,D=*I++;
            const auto Span=[](Tip L,Tip R){return std::abs(L.X-R.X)+std::abs(L.Y-R.Y);};
            const int N=1+int(1.8*(Span(A,B)+Span(B,C)+Span(C,D)));
            for (int J=0;J<=N;++J)
            {
                const double T=double(J)/N,S=1.-T;
                auto Blend=[&](double Tip::* Key)
                {
                    return S*S*S*(A.*Key)+3.*S*T*(S*(B.*Key)+T*(C.*Key))+T*T*T*(D.*Key);
                };
                Tip P{Blend(&Tip::X),Blend(&Tip::Y),Blend(&Tip::Radius)};
                if (Flip) P.X=Size-P.X;
                Touch(P,H);
            }
            A=D;
        }
    }
    // Opposing curls below the water channel. A crest, an uneven coil,
    // broken whiskers and little chased scales on the spine.
    void Apron()
    {
        for (bool Mirror:{false,true})
        {
            Line(.70,{{62,70,1.1},{131,119,12},{135,27,12},{180,89,8},
                      {204,121,12},{220,78,12},{256,112,10}},Mirror);
            Line(.69,{{99,52,1},{137,62,10},{153,38,4},{173,59,1.7}},Mirror);
            Line(.78,{{110,83,1.4},{131,125,13},{181,107,8},{158,89,6},
                      {144,79,5},{138,99,2},{151,95,1}},Mirror);
            Line(.40,{{96,98,1.4},{112,145,6},{154,106,5},{179,135,2}},Mirror);
            Line(.57,{{163,77,1.3},{198,54,7},{202,106,2},{218,67,1.1}},Mirror);
            Line(.55,{{211,67,1},{222,39,8},{243,65,8},{256,48,2.3}},Mirror);
            Touch({182,82,3.4},.98);
            Line(.66,{{151,134,1.4},{181,109,7},{232,166,8},{244,134,3}},Mirror);
            Line(.60,{{178,128,1},{211,144,6},{170,156,7},{213,154,2.4}},Mirror);
            Line(.45,{{201,116,1.3},{211,123,6},{239,109,5},{239,120,1.5}},Mirror);
            for (int J=0;J<6;++J)
            {
                const double U=185.+J*10.;
                const double V=91.+8.*std::sin(.92*J);
                const double X=Mirror ? Size-U : U;
                Touch({X,V,3.4},.92);
            }
            Line(.70,{{198,168,1.5},{219,182,5},{232,138,9},{256,161,10}},Mirror);
            Line(.59,{{230,180,1.1},{248,177,5},{236,193,5},{256,195,1.1}},Mirror);
        }
        Touch({256,133,9.},.97);
        Touch({256,178,4.6},.91);
    }
    void Wings()
    {
        for (bool Mirror:{false,true})
        {
            Line(.62,{{254,361,8},{239,370,9},{206,329,8},{198,376,1.8}},Mirror);
            Line(.73,{{252,373,3},{229,369,8},{225,381,8},{204,364,1.3}},Mirror);
            Line(.64,{{248,394,6},{234,381,8},{225,409,7},{201,395,1.5}},Mirror);
            for (int I=0;I<8;++I)
            {
                const double X=198.+6.1*I,Y=367.-6.*std::sin(.57*I);
                Line(.56+.04*I,{{X,Y,2.6},{X-6.,Y+9.,3.7},{X-5.,Y+18.,3.4},{X+2.,Y+23.,.9}},Mirror);
            }
            Line(.54,{{253,342,3.3},{243,346,4},{226,337,2.4},{225,330,1}},Mirror);
            Line(.47,{{252,339,2.2},{239,333,4},{253,324,4},{237,322,.6}},Mirror);
        }
        Line(.93,{{269,413,.8},{273,393,6},{245,388,13},{259,367,7.4},
                  {267,354,6},{245,341,6},{245,357,1.3}});
        Line(.82,{{257,385,4},{270,418,10},{231,401,7},{219,421,1.3}});
        Line(.54,{{252,403,2},{273,439,6},{232,421,6},{251,414,1.5}});
        Line(.52,{{258,352,2.3},{272,350,6},{271,321,4},{262,324,1}});
        Touch({253,348,3.1},1.);
        Touch({255,372,6.2},.97);
    }

    // Pack two small patches of fired grit beside the round impression.
    // Each stores slope, pits and the longer streaks left by rain.
    static double Grain(int X,int Y)
    {
        std::uint32_t N=std::uint32_t(X)*0x823ca3f1u+std::uint32_t(Y)*0x9f473c39u;
        N^=N>>16;
        N*=0x7889327du;
        N^=N>>15;
        return double(N&65535u)/65535.;
    }
    static double Cloud(double U,double V)
    {
        const int X=int(std::floor(U)),Y=int(std::floor(V));
        const double A=Ramp(U-X),B=Ramp(V-Y);
        return (1.-B)*((1.-A)*Grain(X,Y)+A*Grain(X+1,Y))+
            B*((1.-A)*Grain(X,Y+1)+A*Grain(X+1,Y+1));
    }
    static std::uint8_t Byte(double V)
    {
        return std::uint8_t(std::clamp(V,0.,1.)*255.+.5);
    }
    static void Speckle(std::uint8_t* Pixel,int X,int Y)
    {
        auto Clay=[](double U,double V)
        {
            const double S=Cloud(U*.27,V*.205),T=Cloud(U*.54,V*.4);
            return .56*S+.44*T-.68*Ramp((T-.75)*5.);
        };
        Pixel[2]=Byte(.5+1.56*(Clay(X-1,Y)-Clay(X+1,Y)));
        Pixel[1]=Byte(.5+1.94*(Clay(X,Y-1)-Clay(X,Y+1)));
        Pixel[0]=Byte(.74*Clay(X,Y)+.26*Grain(X,Y));
        const double Track=Cloud(X*.051,Y*.014),Silt=Cloud(X*.18+2.9*Track,Y*.021);
        Pixel[3]=Byte(.50*Track+.32*Silt+.18*Cloud(X*.15,Y*.10));
    }

public:
    bool Paint(std::uint8_t* BGRA,int Count)
    {
        if (!BGRA || Count!=Bytes) return false;
        std::fill(Heights.begin(),Heights.end(),0.f);
        Apron();
        Wings();
        for (int Y=0;Y<Size;++Y) for (int X=0;X<Size;++X)
        {
            const bool Round=Y>=256;
            const double U=(X+.5-256.)/(Round ? 112. : 240.);
            const double V=(Y+.5-(Round ? 376. : 24.))/(Round ? 112. : 200.);
            // Leave room for the fired rim and its tiny recessed fillet.
            const double A=std::abs(U),W=U*U;
            const double Border=Round ? .76-std::sqrt(W+V*V) :
                std::min({1.06*(.982-A),V-(.072-.068*W),.978-.215*A-.35*W-.135*W*W*W*W-V});
            const double Raised=Ramp((Border-.018)/.048)*(1.-Ramp((Border-.075)/.036));
            const double Dip=Ramp((Border-.083)/.050)*(1.-Ramp((Border-.15)/.023));
            const double Inside=Ramp((Border+.018)/.031);
            const int P=Y*Size+X;
            const double Ink=Heights[P]*Ramp((Border-.139)/.071);
            Heights[P]=float(.28+.21*Inside+.22*Raised-.13*Dip+.50*Ink);
            auto* Row=BGRA+4*P;
            Row[0]=Byte(Heights[P]);
            Row[3]=Byte(Inside*(.72+.19*Raised-.29*Dip+.24*Ink));
        }
        for (int Y=0;Y<Size;++Y) for (int X=0;X<Size;++X)
        {
            const int P=Y*Size+X;
            auto* Row=BGRA+4*P;
            if (Y>=256 && (X<142 || X>=370))
            {
                Speckle(Row,X,Y);
                continue;
            }
            const double DX=X && X+1<Size ? Heights[P-1]-Heights[P+1] : 0.;
            const double DY=Y && Y+1<Size ? Heights[P-Size]-Heights[P+Size] : 0.;
            const double K=Y>=256 ? 1.67 : 2.43;
            const double Scale=.5*K/std::sqrt(1.+K*K*(DX*DX+DY*DY));
            Row[2]=Byte(.5+DX*Scale);
            Row[1]=Byte(.5+DY*Scale);
        }
        return true;
    }
};
}
