// Overture place kinds -> trades of the street signs: 0 food, 1 retail, 2 health, 3 school, 4 service, 5 other. Churches, offices, parks and
// public places have none.
const KINDS = {
  0: 'restaurant cafe coffee_shop casual_eatery bar fast_food_restaurant non_alcoholic_beverage_venue lounge food_and_drink food_and_beverage_store bakery',
  1: 'fashion_and_apparel_store convenience_store shopping personal_care_and_beauty_store flowers_and_gifts_store sporting_goods_store electronics_store books_music_and_video_store hardware_home_and_garden_store arts_crafts_and_hobby_store eyewear_store',
  2: 'hospital dental_clinic specialized_health_care surgery pharmacy_and_drug_store diagnostics_imaging_or_lab_service complementary_and_alternative_medicine health_care outpatient_care_facility',
  3: 'specialty_school education',
  4: 'personal_or_beauty_service gym fitness_studio real_estate_service wellness_service animal_or_pet_service travel_service laundry_service',
  5: 'hotel lodging bank_or_credit_union movie_theater music_venue',
};
const TRADES = new Map(Object.entries(KINDS).flatMap(([trade, kinds]) => kinds.split(' ').map(k => [k, +trade])));
export const shopTrade = kind => TRADES.get(kind);
