#pragma once

// Original lamp and body channels reviewed against the site builders.
// Count individual lanterns, including the historic displays in Ulsan.
// Each panel runs between adjacent meridians and two source profile levels.
// Loops counts closed gallery rails and lamp hoops in the body mesh.
namespace KoopBeacon
{
struct Site
{
    const char* Id;
    unsigned Rooms, Panels, Loops=0;
};

inline constexpr Site Survey[]={
    {"uljin-jukbyeon-lighthouse",1,8,3},
    {"ulsan-ganjeolgot-lighthouse",2,96,7},
    {"ulsan-ulgi-lighthouse",2,60,7},
    {"busan-yeongdo-lighthouse",1,28,3},
    {"busan-cheongsapo-lighthouse",1,12,3},
    {"busan-songjeong-lighthouse",1,24},
    {"tongyeong-somaemuldo-lighthouse",1,12,8},
    {"yeonggwang-beopseongpo-lighthouse",1,8},
    {"buan-wido-lighthouse",1,16},
    {"jeju-seopjikoji-lighthouse",1,8},
    {"seogwipo-seongsan-lighthouse",2,24},
    {"ulleung-dodong-lighthouse",1,16,4},
    {"ulleung-dokdo-lighthouse",1,16,4},
    {"pohang-guryongpo-lighthouse",1,12,3},
};
}
