// Inside KoopJeongjeon::Timber. The chamber doors, unlike the tall
// columns, have no shared vertices across the two halves of each stud.
struct Plank
{
    Point Lower[2]{},Upper[2]{};
    int Fittings=0;
    bool Read(const View& Wood,const Part& Piece)
    {
        if (Piece.Points.size()!=4 || Piece.Faces.size()!=2) return false;
        Point P[4];
        for (int I=0;I<4;++I)
        {
            P[I]=Wood.At(Piece.Points[I]);
            if (std::abs(P[I].P[0]+451.2f)>.8f || P[I].N[0]>-.995f) return false;
        }
        std::sort(P,P+4,[](const Point& A,const Point& B){return A.P[2]<B.P[2];});
        if (P[0].P[1]>P[1].P[1]) std::swap(P[0],P[1]);
        if (P[2].P[1]>P[3].P[1]) std::swap(P[2],P[3]);
        for (int I=0;I<2;++I)
        {
            Lower[I]=P[I];
            Upper[I]=P[I+2];
            if (std::abs(Lower[I].P[2]-222.f)>1.f || std::abs(Upper[I].P[2]-570.f)>1.f ||
                std::abs(Lower[I].P[1]-Upper[I].P[1])>1.f) return false;
        }
        return std::abs(Lower[1].P[1]-Lower[0].P[1]-29.3f)<1.5f &&
               std::abs(Upper[1].P[1]-Upper[0].P[1]-29.3f)<1.5f;
    }
};
struct Half
{
    Point L{},R{},Tip{};
    bool Read(const View& Wood,const Part& Piece)
    {
        if (Piece.Points.size()!=3 || Piece.Faces.size()!=1) return false;
        L=Wood.At(Piece.Points[0]);
        R=Wood.At(Piece.Points[1]);
        Tip=Wood.At(Piece.Points[2]);
        if (Tip.P[0]>L.P[0]) std::swap(Tip,L);
        if (Tip.P[0]>R.P[0]) std::swap(Tip,R);
        if (L.P[1]>R.P[1]) std::swap(L,R);
        return std::abs(Tip.P[0]+455.2f)<.8f && std::abs(L.P[0]+453.2f)<.8f &&
               std::abs(L.P[0]-R.P[0])<.1f && std::abs(L.P[2]-R.P[2])<.1f &&
               std::abs(R.P[1]-L.P[1]-9.4f)<1.5f &&
               std::abs(Tip.P[1]-.5f*(L.P[1]+R.P[1]))<1.05f &&
               std::abs(std::abs(Tip.P[2]-L.P[2])-6.f)<.8f;
    }
    bool operator<(const Half& Other) const
    {
        return L.P[2]!=Other.L.P[2] ? L.P[2]<Other.L.P[2] : L.P[1]<Other.L.P[1];
    }
};
std::vector<Plank> Boards;
std::vector<Half> Upper,Lower;

void CutBoard(const Plank& B)
{
    using namespace KoopGate;
    struct Edge {double Inset,Recess,Ny;};
    std::vector<Edge> Lip{{0.,2.93,-1.},{0.,.68,-.98}};
    if (!Compact)
    {
        Lip.push_back({.073,.34,-.88});
        Lip.push_back({.21,.143,-.59});
    }
    Lip.push_back({.54,.015,-.085});
    const int Rows=Compact ? 2 : 18,Channels=Compact ? 3 : 15;
    const int Stride=2*int(Lip.size())+Channels-1;
    const double Phase=B.Lower[0].P[1]*.0345;
    for (int H=0;H<=Rows;++H)
    {
        const double T=double(H)/Rows;
        auto Side=[&](int I){return B.Lower[I].P[1]*(1.-T)+B.Upper[I].P[1]*T;};
        const double Span=Side(1)-Side(0);
        for (int J=0;J<Stride;++J)
        {
            const int Rim=std::min(J,Stride-1-J);
            double Width=0.,Recess=0.,Ny=0.;
            if (Rim<int(Lip.size()))
            {
                const Edge& E=Lip[Rim];
                const bool Left=J==Rim;
                Width=Left ? E.Inset : Span-E.Inset;
                Recess=E.Recess;
                Ny=Left ? E.Ny : -E.Ny;
            }
            else
            {
                const double U=double(J+1-int(Lip.size()))/Channels;
                Width=.54+(Span-1.08)*U;
                const double A=U*Turn*.5,Cup=.13+.044*std::sin(Phase+4.3*T);
                Recess=-Cup*std::sin(A);
                Ny=-Cup*std::cos(A)*Turn*.5/(Span-1.08);
            }
            Point V=B.Lower[0];
            const double A=Width/Span;
            V.P[0]+=float(Recess);
            V.P[1]=float(Side(0)+Width);
            V.P[2]=float(B.Lower[0].P[2]*(1.-T)+B.Upper[0].P[2]*T);
            V.N[0]=float(-std::sqrt(std::max(0.,1.-Ny*Ny)));
            V.N[1]=float(Ny);
            V.N[2]=0.f;
            V.UV[0]=float(Width/204.8);
            V.UV[1]=float(.01*(V.P[2]-B.Lower[0].P[2]));
            V.Tags[0]=2.f;
            V.Tags[1]=float(Phase);
            for (int K=0;K<3;++K)
            {
                auto Dye=[&](int I){return (1.-T)*B.Lower[I].Colour[K]+T*B.Upper[I].Colour[K];};
                V.Colour[K]=float(((1.-A)*Dye(0)+A*Dye(1))*(1.-.13*Recess));
            }
            const Id Index=Place(V);
            if (H && J)
            {
                const Id First=Index-Stride-1;
                Face(First,First+1,Index-1);
                Face(First+1,Index,Index-1);
            }
        }
    }
    ++Doors;
}

void CutStud(const Half& Top,const Half& Bottom,double Back)
{
    using namespace KoopGate;
    const Vec L=Position(Top.L),R=Position(Top.R);
    const double Centre=(L[1]+R[1])*.5,Level=L[2];
    const Vec Ends[]={R,Position(Top.Tip),L,Position(Bottom.Tip)};
    std::vector<Vec> Rim;
    const int Arc=Compact ? 0 : 4;
    for (int J=0;J<4;++J)
    {
        const Vec C=Ends[J];
        const Vec Before=Delta(Ends[(J+3)%4],C),After=Delta(Ends[(J+1)%4],C);
        for (int I=0;I<=Arc;++I)
        {
            const double T=Arc ? double(I)/Arc : .5;
            Rim.push_back(Add(Add(C,Before,.116*(1.-T)*(1.-T)),After,.116*T*T));
        }
    }
    struct Pass {double Scale,Height,Edge;};
    // Back flange, rolled arris and the central iron pin. End heights are
    // read from the two original tips, not from a fixed equipment size.
    std::vector<Pass> Steps{{.98,-.38,.04},{1.,-.22,.28}};
    if (!Compact) Steps.push_back({.995,-.12,.56});
    Steps.push_back({.94,0.,.83});
    if (!Compact)
    {
        Steps.push_back({.86,.025,.41});
        Steps.push_back({.47,.03,.11});
        Steps.push_back({.40,-.03,.04});
    }
    Steps.push_back({.32,.12,.47});
    if (!Compact)
    {
        Steps.push_back({.295,.39,.71});
        Steps.push_back({.22,.64,.53});
    }
    const int N=int(Rim.size()),Rows=int(Steps.size());
    const Vec Hub{L[0]-.77,Centre,Level};
    auto At=[&](int J,int I)
    {
        if (J>=Rows) return Hub;
        const Vec P=Rim[(I+N)%N];
        const Pass Q=Steps[J];
        const double X=J==0 ? Back-Q.Height : L[0]+(P[0]-L[0])*Q.Scale-Q.Height;
        return Vec{X,Centre+(P[1]-Centre)*Q.Scale,Level+(P[2]-Level)*Q.Scale};
    };
    auto Vertex=[&](Vec P,Vec NormalAt,double Wear)
    {
        Point V=Top.L;
        for (int K=0;K<3;++K)
        {
            V.P[K]=float(P[K]);
            V.N[K]=float(NormalAt[K]);
        }
        V.UV[0]=float(P[1]*.01);
        V.UV[1]=float(P[2]*.01);
        V.Tags[0]=3.f;
        V.Tags[1]=float(Wear);
        return Place(V);
    };
    const Id Start=Vertices;
    for (int J=0;J<Rows;++J) for (int I=0;I<N;++I)
    {
        const auto Radial=Delta(At(J+1,I),At(J>0 ? J-1 : 0,I));
        const auto Edge=Delta(At(J,I+1),At(J,I-1));
        Vertex(At(J,I),Unit(Cross(Radial,Edge)),Steps[J].Edge);
    }
    const Id Cap=Vertex(Hub,{-1.,0.,0.},.27);
    for (int J=0;J<Rows;++J) for (int I=0;I<N;++I)
    {
        const Id A=Start+J*N+I,B=Start+J*N+(I+1)%N;
        if (J+1==Rows) Face(A,B,Cap);
        else
        {
            Face(A,B,A+N);
            Face(B,B+N,A+N);
        }
    }
    ++Studs;
}

bool Assemble()
{
    if (Boards.size()!=228 || Upper.size()!=684 || Lower.size()!=684) return false;
    std::sort(Upper.begin(),Upper.end());
    std::sort(Lower.begin(),Lower.end());
    for (const auto& B:Boards) CutBoard(B);
    for (unsigned I=0;I<Upper.size();++I)
    {
        const Half& Top=Upper[I];
        const Half& Bottom=Lower[I];
        if (KoopGate::Position(Top.L)!=KoopGate::Position(Bottom.L) ||
            KoopGate::Position(Top.R)!=KoopGate::Position(Bottom.R)) return false;
        auto It=std::find_if(Boards.begin(),Boards.end(),[&](const Plank& B)
        {
            return Top.L.P[1]>B.Lower[0].P[1] && Top.R.P[1]<B.Lower[1].P[1] &&
                   Bottom.Tip.P[2]>B.Lower[0].P[2] && Top.Tip.P[2]<B.Upper[0].P[2];
        });
        if (It==Boards.end() || ++It->Fittings>3) return false;
        CutStud(Top,Bottom,It->Lower[0].P[0]);
    }
    return std::all_of(Boards.begin(),Boards.end(),[](const Plank& B){return B.Fittings==3;});
}
