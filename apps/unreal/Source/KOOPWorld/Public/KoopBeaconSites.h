#pragma once

// Only the original named glow channels reviewed against the site builders.
// Count individual lanterns, including the historic displays in Ulsan.
// Each panel runs between adjacent meridians and two source profile levels.
namespace KoopBeacon
{
struct Site
{
    const char* Id;
    unsigned Rooms, Panels;
};

inline constexpr Site Survey[]={
    {"uljin-jukbyeon-lighthouse",1,8},
    {"ulsan-ganjeolgot-lighthouse",2,96},
    {"ulsan-ulgi-lighthouse",2,60},
    {"busan-yeongdo-lighthouse",1,28},
    {"busan-cheongsapo-lighthouse",1,12},
    {"busan-songjeong-lighthouse",1,24},
    {"tongyeong-somaemuldo-lighthouse",1,12},
    {"yeonggwang-beopseongpo-lighthouse",1,8},
    {"buan-wido-lighthouse",1,16},
    {"jeju-seopjikoji-lighthouse",1,8},
    {"seogwipo-seongsan-lighthouse",2,24},
    {"ulleung-dodong-lighthouse",1,16},
    {"ulleung-dokdo-lighthouse",1,16},
    {"pohang-guryongpo-lighthouse",1,12},
};
}
