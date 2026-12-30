# 서울 국가유산 실측 자료 / Seoul heritage surveys

국가유산청 실측모델링 84건을 82개 지점에 사용합니다. 석류문과 희극문의 두 형식은 각각 한 장소를 나타내며 OBJ 변환본을 우선하고 불러오기에 실패하면 FBX 변환본을 사용합니다.

Korea Heritage Service, Republic of Korea. 84 measured models for 82 sites. The two duplicate gates use the OBJ conversion first and the FBX conversion as a fallback. Original terms and links are listed below.

명정전 남행각과 이번에 추가한 종묘 20건, 성균관 6건은 OBJ에서 직접 변환했습니다. 명정전 남행각만 주변 지면을 일부 잘라냈습니다. 나머지 원본을 Blender에서 가져와 단위를 맞추고 gltfpack으로 단순화했습니다. 텍스처는 WebP로 변환했습니다. 출입문, 계단 보행 높이, 관람 동선과 배치는 게임용 추정치입니다. 화면에 보이는 모든 공간이 실제 관람 가능 구역이라는 뜻은 아닙니다.

The south gallery, 20 Jongmyo and six Sungkyunkwan models were converted directly from OBJ. The south gallery has its surrounding ground trimmed. Other surveys were imported in Blender, scaled, simplified with gltfpack and textured with WebP. Door openings, walk heights, tours and map placement are approximations for the game. They do not indicate real public access.

Map anchors adapted from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. Coordinates use the Seoul game origin.

종묘와 서울 문묘 및 성균관의 실측 모형은 기존 4건을 포함해 30건입니다. 로컬 서버에서 각 관람 지점의 출발 위치로 이동한 뒤 안내 보행을 검사합니다. 세자재실과 칠사당은 출입도 검사합니다.

To check the 30 approaches, start Vite and run the command below with its URL. Each walk starts separately. The Crown Prince Chamber and Chilsadang also have entry and exit checks.

```sh
node scripts/survey-walks.mjs http://localhost:5173/ build/precincts 4562 4563 4564 4565 4566 4567 4568 4569 4570 4571 4572 4573 4574 4575 4576 4577 4578 4579 4580 4581 4583 4584 4585 4587 4588 4589 4590 4591 4592 4593
```

|자료 / Source|형식 / Type|이용 범위 / Terms|SHA-256 (ZIP)|
|---|---|---|---|
|[경복궁 건순합](https://www.data.go.kr/data/15115264/fileData.do)|OBJ|공공누리 제1유형|764c3141115bbe1191442f4a00b5a19040e89ae66cbfa89d4e076cd1c958acd7|
|[경복궁 근정문및행각 동행각](https://www.data.go.kr/data/15115257/fileData.do)|FBX|공공누리 제1유형|1b0ce2c2ba5d25101fede2744b2bf1cdc9407e1d1eeeb6b977499fce0c0e2444|
|[경복궁 대전내소주방](https://www.data.go.kr/data/15115269/fileData.do)|OBJ|공공누리 제1유형|c49c5d5f2c97d56ca1d3194b9ebcc7fbb52481c35fcdad83f9df20d7cd21ad41|
|[경복궁 대전외소주방](https://www.data.go.kr/data/15115271/fileData.do)|OBJ|공공누리 제1유형|18dd8a89dc58f099891c313c104a6ddbfae8fc79e4292a5d007bec999e4f0581|
|[경복궁 덕광문](https://www.data.go.kr/data/15115268/fileData.do)|OBJ|공공누리 제1유형|814789e0b9baae37280e8440c11a59db4ffa6fb1bb03eba3507d10cf7f1fbb96|
|[경복궁 만춘전](https://www.data.go.kr/data/15115248/fileData.do)|FBX|공공누리 제1유형|bc949eb72016f0bc3cb25d29e305c67d5852b191968c5e200aa6e0cc01aa8385|
|[경복궁 사정전동행각](https://www.data.go.kr/data/15115262/fileData.do)|FBX|공공누리 제1유형|49cef3f0a62bd5523de1c6f7cb13110e08792a4baf0e31345bc21066f3adfc96|
|[경복궁 사정전서행각](https://www.data.go.kr/data/15115263/fileData.do)|FBX|공공누리 제1유형|c2cc615ffc60ddd494ab7dc727d00b152d479b4514986bc3b0b802ce252a8192|
|[경복궁 연수문](https://www.data.go.kr/data/15092143/fileData.do)|FBX|제한 없음|1cbd84e6f88fdb46e776a9e425c571c071ae9b1abc3d0672eea9594056d6a4b2|
|[경복궁 자경전 동행각](https://www.data.go.kr/data/15115312/fileData.do)|OBJ|공공누리 제1유형|ded4ac513e35e98fa4f28d07bccc0a939c15b67b9959e446ddb117c152c7d9ef|
|[경복궁 자선당](https://www.data.go.kr/data/15115295/fileData.do)|OBJ|공공누리 제1유형|7081943aab8022595ace5c4202381533251b879e4eb03b1fce2f1c86475a6390|
|[경복궁 제수합](https://www.data.go.kr/data/15115296/fileData.do)|OBJ|공공누리 제1유형|6c27d89816a7fc8ef4a29d4b2b6235d8d3df33829a80daae69a9fa418f1257b0|
|[경복궁 집경당 서행각](https://www.data.go.kr/data/15115279/fileData.do)|OBJ|공공누리 제1유형|970a327a985aa4e04cbcc993b5da9622f04dd7a9417cd2e968b575c488c45bb8|
|[경복궁 태원전](https://www.data.go.kr/data/15115286/fileData.do)|OBJ|공공누리 제1유형|931fb55624c964114076003349587c8fd110792b2736e303dbde0332311513ef|
|[경복궁 태원전 남행각](https://www.data.go.kr/data/15115287/fileData.do)|OBJ|공공누리 제1유형|eb66d1cce15c5f45bc92f01cce423688be96ef79e4f5ff6d22bc223036b4241c|
|[경복궁 흥례문동행각](https://www.data.go.kr/data/15115258/fileData.do)|FBX|공공누리 제1유형|4355ea30ca0156106b220d7e8e292e1de5b372cf188b165df2e4adda492d35f4|
|[덕수궁 경효전(덕홍전)](https://www.data.go.kr/data/15104841/fileData.do)|FBX|제한 없음|95bb7e0ef72a8593e11efea6241502866d3d99228d6c7e98d282a1d524d6715d|
|[덕수궁 경효전(덕홍전)남행각](https://www.data.go.kr/data/15104843/fileData.do)|FBX|제한 없음|653fc4630aaf8f43863032591e47454a956e18816d016ab01cbc2a42f2185bce|
|[덕수궁 석류문](https://www.data.go.kr/data/15104814/fileData.do)|OBJ|제한 없음|b0a3b896d47d2faeb1df5a936d5dec2e79f8508b2918135bc5aaee6e81bf520b|
|[덕수궁 석류문](https://www.data.go.kr/data/15104847/fileData.do)|FBX|제한 없음|a8ebacc74ccd10a3ffd951c1e9b310f793ea8d31dac519946f463d1213129db4|
|[덕수궁 석어당](https://www.data.go.kr/data/15104853/fileData.do)|FBX|제한 없음|db35a15c2c6919f4c95bffd91a29ed8af1472b99bb80f54bfd5df9ee2ace2a7f|
|[덕수궁 용덕문](https://www.data.go.kr/data/15104819/fileData.do)|OBJ|제한 없음|e64fe1ebd0bb1746ae8dd86239c2c051c939d8422c8dd15f3f59b48642dd36fe|
|[덕수궁 용안문](https://www.data.go.kr/data/15104820/fileData.do)|OBJ|제한 없음|1fe222fb9ba021678b90b6f699453d47a67148937ede846bb032e6be32f37be7|
|[덕수궁 유현문](https://www.data.go.kr/data/15104868/fileData.do)|FBX|제한 없음|3ca6e359271ae4c0a9cb252fdc104d26ed5673feb05e4e6c272f1cd963b91557|
|[덕수궁 평성문](https://www.data.go.kr/data/15104891/fileData.do)|FBX|제한 없음|7be085e7eca38208959b4c2c78e871a9ecfb06edd40e881f7b5b8f364d4275c8|
|[덕수궁 희극문](https://www.data.go.kr/data/15104834/fileData.do)|OBJ|제한 없음|dc063dd4d505f027e326751834042b4e3dc1cbcf29033a1d8617d565350cc624|
|[덕수궁 희극문](https://www.data.go.kr/data/15104897/fileData.do)|FBX|제한 없음|f5b2e0fea95d41c90a241c9765e2687d1f705a524032f8e9e46dc0c804798120|
|[사직단 내유담장](https://www.data.go.kr/data/15115299/fileData.do)|OBJ|공공누리 제1유형|ca0bcdadc0b54cba47b4dd033e7db3ce56c3d7568721b35ffbbeba55fab5d28e|
|[사직단 내유문](https://www.data.go.kr/data/15115300/fileData.do)|OBJ|공공누리 제1유형|fa46f9b696c7b986eb1d0ea93e4667922a8620b0acd3a7a49e7bb71b96272e5f|
|[사직단 사단과직단](https://www.data.go.kr/data/15115303/fileData.do)|OBJ|공공누리 제1유형|e94cd64298b9707c9c631a729508ed5b68f0262b0dba2999ebe2821a530014b8|
|[사직단 서신문 및 좌우담장](https://www.data.go.kr/data/15115304/fileData.do)|OBJ|공공누리 제1유형|094f7ef031b0e4b001dd387d79c5b2228e0adf726a3cbe2b67a00ab19e1a250d|
|[서울문묘 및 성균관 대성전](https://www.data.go.kr/data/15114562/fileData.do)|OBJ|공공누리 제1유형|969de84a6151804e467c11b82cc2258db49b29ad6ae65c3a195b2c9988eba93a|
|[서울문묘 및 성균관 동무](https://www.data.go.kr/data/15114563/fileData.do)|OBJ|공공누리 제1유형|33cbe7dd60c1dca30977d08d948378a519cdfaffe51eeb5b1a9f6dde0e748823|
|[서울문묘 및 성균관 동재](https://www.data.go.kr/data/15114564/fileData.do)|OBJ|공공누리 제1유형|185b1aa7748b68614eb0f97d1a52699420291429f8461fbfff089de9800c6c72|
|[서울문묘 및 성균관 명륜당](https://www.data.go.kr/data/15114565/fileData.do)|OBJ|공공누리 제1유형|e4c28b6f4486ae09ad4a0c68f72a91c0b34b5f75a970f001c1ec7f05fc867b3c|
|[서울문묘 및 성균관 서재](https://www.data.go.kr/data/15114567/fileData.do)|OBJ|공공누리 제1유형|3f533b16bd6473f6287fff42943225c11600dfd3ddbbfcc9bf4586e2152a6e38|
|[서울문묘 및 성균관 신삼문](https://www.data.go.kr/data/15114568/fileData.do)|OBJ|공공누리 제1유형|a3653efbacb68e232fba69f889942c341a58bc2f0a9b7567c48ed23687cacb9f|
|[종묘 공민왕신당](https://www.data.go.kr/data/15114569/fileData.do)|OBJ|공공누리 제1유형|9d1787c21e4d03214d2d56ec5d88273586df475cbaf8018cde13a24ea241227f|
|[종묘 공신당](https://www.data.go.kr/data/15114570/fileData.do)|OBJ|공공누리 제1유형|798d9bf548f2203994192e9d3c781fc354f3f632abc9f0da6a4d0d703408a343|
|[종묘 남신문](https://www.data.go.kr/data/15114571/fileData.do)|OBJ|공공누리 제1유형|46d8930e12b992ce1aef84019568a0da2269ff1e94528e9231620aa5549b2a57|
|[종묘 동문](https://www.data.go.kr/data/15114573/fileData.do)|OBJ|공공누리 제1유형|56fc9fcec82a791853149c1eec9c37dcd2f4cc21d8e03d98dc7024899a1b5faa|
|[종묘 망묘루](https://www.data.go.kr/data/15114574/fileData.do)|OBJ|공공누리 제1유형|683a65e3787b38d055804e21afce569635a37eb7dc7e24cfe649b3fd99ea6620|
|[종묘 서문](https://www.data.go.kr/data/15114575/fileData.do)|OBJ|공공누리 제1유형|7c7dce86f5dedab6aa7d140bd1ac1aac8bd2f3d5d8874e72ed4683f8a73d5d6e|
|[종묘 수복방](https://www.data.go.kr/data/15114577/fileData.do)|OBJ|공공누리 제1유형|9d8a89a21c09a06b09730f2031c3bd13a73852eb1d782ed017067c7e0303c58a|
|[종묘 어목욕청 및 정문](https://www.data.go.kr/data/15114578/fileData.do)|OBJ|공공누리 제1유형|cba98ffa49453e8feab8c22c7d48aafa28c2aaed71edfc5630e6a1567a27ed04|
|[종묘 어재실](https://www.data.go.kr/data/15114579/fileData.do)|OBJ|공공누리 제1유형|0bfdd9ddb7c0c860d1806eb32f15dc30968567336033f2d3492fd2a04c923e77|
|[종묘 영녕전 남신문](https://www.data.go.kr/data/15114580/fileData.do)|OBJ|공공누리 제1유형|d69dc5c15845a61add2923d74e312c6230f0362b7b12d6b46fe1602e0a61fb7a|
|[종묘 영녕전 동문](https://www.data.go.kr/data/15114581/fileData.do)|OBJ|공공누리 제1유형|4bd0456da131559e134031f990c1543b46c8bb19ae2ab4d23e2d06d92c100af0|
|[종묘 영녕전 서문](https://www.data.go.kr/data/15114583/fileData.do)|OBJ|공공누리 제1유형|9eea1badf74c41a4a99d39f856903bfa12b767a256fc434383605f701b3d5b19|
|[종묘 영녕전](https://www.data.go.kr/data/15114584/fileData.do)|OBJ|공공누리 제1유형|875952814cc084af7f4e4bc26a2c0237a63911ecc736554a22bb22d4af16e921|
|[종묘 영녕전 제기고](https://www.data.go.kr/data/15114585/fileData.do)|OBJ|공공누리 제1유형|57bd54d89551641cf1ef29bad04c8444562753fdc7c538912c95641e99a52d46|
|[종묘 외대문](https://www.data.go.kr/data/15114587/fileData.do)|OBJ|공공누리 제1유형|7c4677f35abd148d46ad900fb8ca0093d580447f93a745688844f6ca39be06a3|
|[종묘 전사청 남행각](https://www.data.go.kr/data/15114588/fileData.do)|OBJ|공공누리 제1유형|52e04e9d59e056498fd1a33c1b3dc95a3d430c07fb2424bfd3b6726a6bc4ac28|
|[종묘 전사청 동행각](https://www.data.go.kr/data/15114589/fileData.do)|OBJ|공공누리 제1유형|f5003861a3a9aeec8803d1b72f4d15043c98d89707a48050cfafe10daf4ae13a|
|[종묘 전사청 서행각](https://www.data.go.kr/data/15114590/fileData.do)|OBJ|공공누리 제1유형|773dcc7b0bcba22e1ab6652c1a525154e8e4afbc6b72b363478dafd089a76540|
|[종묘 전사청](https://www.data.go.kr/data/15114591/fileData.do)|OBJ|공공누리 제1유형|b10da9c0e619cc2ae678c7edff3251cac363cf208a08fb66c58976980d5293b9|
|[종묘 향대청](https://www.data.go.kr/data/15114593/fileData.do)|OBJ|공공누리 제1유형|6a980fe1d55e44083ff88e2c6d74172443092616a6e7567046f619fff311f783|
|[서울문묘 및 성균관 서무](https://www.data.go.kr/data/15114566/fileData.do)|OBJ|공공누리 제1유형|ab60a64fe0b5996b102dd4dd91587af9b322205a1acd4feca4555f5476b172a8|
|[종묘 대문간채](https://www.data.go.kr/data/15114572/fileData.do)|OBJ|공공누리 제1유형|4f1890d4f05e6b92088eef2c196a04738c9083559d8975275d03967a20dd0539|
|[종묘 세자재실](https://www.data.go.kr/data/15114576/fileData.do)|OBJ|공공누리 제1유형|b1bc03b2dc055229bfd2c933f0e62455873a937ffbd0810b3de3d0cd7be731bf|
|[종묘 칠사당](https://www.data.go.kr/data/15114592/fileData.do)|OBJ|공공누리 제1유형|2f06908e1d32c3ece6c01e8ac81d3cbf803870b7d55b81654a8bad3a9d287f96|
|[창경궁 경춘전](https://www.data.go.kr/data/15114523/fileData.do)|OBJ|공공누리 제1유형|5f936460b4509e99d36335dbd8b198334094e7e751c261c5f13842f0958f57e9|
|[창경궁 명정전 남행각](https://www.data.go.kr/data/15114526/fileData.do)|OBJ|공공누리 제1유형|6200b0deacc2164b87d0644fbab10d5a706d9c5e572fd491ec1e84580918adbc|
|[창경궁 문정전](https://www.data.go.kr/data/15114545/fileData.do)|OBJ|공공누리 제1유형|731a3e1bb3d8fb11ed2c47b85e6314e9faa09214744d55e72134ba74c04cc065|
|[창경궁 문정전 동월랑](https://www.data.go.kr/data/15114544/fileData.do)|OBJ|공공누리 제1유형|9547f10e4adff170a54067e1342f196952c7de5eeab19e809bfe9e3913dd15ad|
|[창경궁 숭문당](https://www.data.go.kr/data/15114547/fileData.do)|OBJ|공공누리 제1유형|cdbc08b1be5c0f1546dabda4e41a2c9efa2d3e3a9b795157594c5156bab7ea7a|
|[창경궁 통명전](https://www.data.go.kr/data/15114551/fileData.do)|OBJ|공공누리 제1유형|68f4544da108319154384f4ad75a3621a320abb905d2a949c783e03781bc10de|
|[창경궁 함인정](https://www.data.go.kr/data/15114552/fileData.do)|OBJ|공공누리 제1유형|b76754b7804e31b691240f38fd30149b157f8a3fe576edb73b97ae80c2805b62|
|[창경궁 환경전](https://www.data.go.kr/data/15114554/fileData.do)|OBJ|공공누리 제1유형|db2c0298de563a0bf2f1ad5bc0b64cc66a7964fbc65b720fbc317e5cb6ae0e28|
|[창덕궁 가정당](https://www.data.go.kr/data/15114657/fileData.do)|OBJ|공공누리 제1유형|441138583b6c0a0945c9d3676fd5cf4b9ce34c0493ca84ed21c7b8d0b612e7e4|
|[창덕궁 선정전 북행각](https://www.data.go.kr/data/15114621/fileData.do)|OBJ|공공누리 제1유형|9d03dce86feee124da6dc5f0031b626147b1eb931c03726adaa7801c78b3d70d|
|[창덕궁 선향재](https://www.data.go.kr/data/15114665/fileData.do)|OBJ|공공누리 제1유형|3f9ad476bb1a83a75fa010b5e4d0983ccc47067abd4eacf11fa3032a993a7c01|
|[창덕궁 숙장문](https://www.data.go.kr/data/15114630/fileData.do)|OBJ|공공누리 제1유형|03faffea887cce3d4f9aaf6619fbefccec5dcc958bc12af19c9ad91286d7c846|
|[창덕궁 애련정](https://www.data.go.kr/data/15114670/fileData.do)|OBJ|공공누리 제1유형|539dae6169b38ff49370ea2e40f7d3e100133c7a01894c3a6e0c623798b139a0|
|[창덕궁 연경당 남측내행각](https://www.data.go.kr/data/15114672/fileData.do)|OBJ|공공누리 제1유형|3cb09327c179aa9c64a031cee3bcb0292bdc1c4e520b99e01ea12bc380599a96|
|[창덕궁 정청](https://www.data.go.kr/data/15114640/fileData.do)|OBJ|공공누리 제1유형|56dbe6501134655de455c1289c806e03865cad5956186fa4ae47cac76d241142|
|[창덕궁 존덕정](https://www.data.go.kr/data/15114641/fileData.do)|OBJ|공공누리 제1유형|d9d0d611c13a7fcfd61babc22928f00152014ab37f016b9b4d3b0019572f9c13|
|[창덕궁 진선문](https://www.data.go.kr/data/15114643/fileData.do)|OBJ|공공누리 제1유형|705cac9d9f5379d43291c67b97f499dfe26101cf6852547c5414cb86b0693a20|
|[창덕궁 진선문 남행각](https://www.data.go.kr/data/15114642/fileData.do)|OBJ|공공누리 제1유형|7052c4f30afb7c4661059c91d752e52cef01333d69a09b88ab36d8900d15fc8a|
|[창덕궁 청의정](https://www.data.go.kr/data/15114645/fileData.do)|OBJ|공공누리 제1유형|26fe3cd65e58fc80a8a544a1c10fdc8ce8bba1ac54c2a4e4f4f7ccb3d37e308f|
|[창덕궁 취한정](https://www.data.go.kr/data/15114647/fileData.do)|OBJ|공공누리 제1유형|d5d9bf914efa76d7131a7c3abb519681ee433ee360cbc648a92c3eee053fa7fa|
|[창덕궁 친선문 북행각](https://www.data.go.kr/data/15114648/fileData.do)|OBJ|공공누리 제1유형|ef7a885064a89b1e1364b3ca30dde7443a63acd49b5f34d16e60d9eb673440d4|
|[창덕궁 폄우사](https://www.data.go.kr/data/15114682/fileData.do)|OBJ|공공누리 제1유형|403451bbd296344ec1d009e3e2ef789008d3b2a1e4f83dac801f7b73cb8cc698|
|[창덕궁 향실](https://www.data.go.kr/data/15114652/fileData.do)|OBJ|공공누리 제1유형|03605f5f14a267b6ce70b9b977036880bec66e4e1d0a713b4e29edb11afb4a4c|

## 정전과 근정문 / Royal halls and gate

[국가유산청 국가유산 디지털 서비스](https://digital.khs.go.kr/) 제공 경복궁 근정문, 경복궁 근정전, 창덕궁 인정전 3D 자료를 게임용으로 변환했습니다. 재질, 음영, 문 개폐, 보행 높이와 충돌 범위는 게임에 맞게 조정했습니다. 근정문은 중앙 통로를 지원합니다.

Korea Heritage Service, Digital Heritage Service. Adaptations of Geunjeongmun, Geunjeongjeon and Injeongjeon include materials, shading, animated entrances and estimated walk surfaces. Only the central passage is accessible at Geunjeongmun.

Run scripts/survey-walks.mjs, scripts/royal-walk.mjs, scripts/hall-walk.mjs and scripts/heritage-walk.mjs with Node, a running game URL and a separate output directory for each. The survey test starts at each of the 82 approaches. The royal test starts at the two palace entrances.

## 종묘와 성균관의 지도 대조 및 왕복 보행

[국가유산청 종묘 관람코스](https://royal.khs.go.kr/ROYAL/contents/R701000000.do?schGroupCode=jms&schGroupCodeNm=%EC%A2%85%EB%AC%98)와 [국사편찬위원회 성균관 배치도 3쪽](https://contents.history.go.kr/data/pdf/eh/eh_r0240_0010.pdf#page=3)에서 주요 건물의 상대 위치를 대조했습니다. 성균관 경내의 연결 구간은 게임에서 정한 경로입니다. 두 곳의 보행 검사는 실제 개방 범위나 관람 허용 시간을 나타내지 않습니다.

- [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright)의 지도 자료를 ODbL에 따라 사용했습니다. `survey.js`의 `footprint`는 건물 윤곽의 way 번호입니다. 22개 모델은 서울 좌표계로 투영한 면적 중심과 최소 회전 사각형의 축을 사용합니다. 축 중 어떤 방향이 정면인지는 기존 모델을 기준으로 정했습니다. 복수의 건물을 묶은 윤곽, 출입문 위치가 따로 필요한 복합 모델 등은 기존 배치를 유지했습니다.
- [종묘 서쪽 길](https://www.openstreetmap.org/way/379994148)은 기존 도로 타일에 빠져 있던 부분을 지형에 맞춰 표시합니다. 남신문과 재궁 연결부의 장애물을 피해 선형 일부를 조정했습니다. 폭은 추정값입니다.
- 게임이 읽은 지면을 2m 간격으로 표본화한 뒤, 두 궁역 GLB의 수직 면 하단을 따라 0.5m 이하 간격으로 지면과의 틈을 검사했습니다. 해당 면의 아랫점을 지면과 겹치도록 내렸습니다. 기존 지형의 절대 표고와 실측 건물의 원본 메시에는 손대지 않았습니다.
- 개발 서버에서 `node scripts/precinct-walks.mjs http://127.0.0.1:5173/ build/precinct-walks`를 실행합니다. 각 정문 앞에서 시작해 이동 입력으로 첫 지점에 돌아옵니다. 결과 폴더에는 화면과 `report.json`이 저장됩니다.

### Map alignment and walking checks

Map geometry © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The footprint field records way IDs. The regression test compares the 22 projected centroids with the OSM footprints in `data/palaces/overture-palaces.json`. The tolerance measures agreement with the stored map. Real-world positional error is unknown. The western path follows way 379994148 with local adjustments. Game terrain samples informed the lower edges of the background walls and plinths. These estimates cannot establish the actual ground elevation or legal visitor access.

The portal lists data set 15114648 as 친선문 북행각. No gate of that name is known in Changdeokgung, and the plan, the length and the high corner fit the range north of 진선문 (Jinseonmun), so the game shows it there. This is an inference.

## 서울시 표고와 종묘 세부 위치 보정

[서울 열린데이터광장 서울시 경사도](https://data.seoul.go.kr/dataList/OA-22241/F/1/datasetView.do)에서 제공한 국토지리정보원 수치지형도 1:5,000 자료를 사용했습니다. 2025년 3월 20일 게시된 등고선 ZIP의 N3P_F002 표고점과 N3L_F001 등고선을 EPSG:5174에서 WGS84로 변환해 서울 게임 원점에 투영했습니다. 2023년 ZIP의 중복 표고점은 제외했습니다.

- 종묘 x 1220~1540, z -1100~-600 구간 8점과 성균관 x 1490~1650, z -2220~-2020 구간 5점에서 기존 지면과 표고 차이의 중앙값을 0.1m로 반올림했습니다. 각 범위 안의 높이를 5.3m와 9.3m 낮췄습니다. 경계 밖에서는 직사각형까지의 거리를 각각 140m와 175m로 나눈 값에 smoothstep을 적용해 보정량을 0까지 줄였습니다. 10m 격자의 중첩 영역에도 같은 값을 적용했습니다.
- 종묘 서쪽 숲의 표고 35.43m 지점은 별도로 보정했습니다. 반경 20m 안에서 30m와 35m 등고선까지의 거리 비율로 높이를 보간하고 35m 폐곡선 안에서 표고점 방향으로 높였습니다. 20~29m 구간에서 기존 사면과 연결했습니다.
- 건물 바닥, 담장, 수면과 섬, 광장도 같은 기준으로 내렸습니다. 이후 scripts/palaces/read-hall-floors.mjs, scripts/paint-palace-grounds.mjs, scripts/build-playgrounds.mjs, scripts/sync-chunk-index.mjs --write 순으로 갱신했습니다. 회귀 검사는 tests/survey-models.mjs에 있습니다. 경계 밖 12점은 보정량 계산에 쓰지 않았습니다.
- 표고점과 등고선 사이의 경사와 단차는 추정입니다. 북쪽 담장 부근 45.62m 표고점 등은 오차가 남습니다. 이 자료로 개별 건물의 기준점이나 절대 측량 정확도를 확정할 수 없습니다.

### 종묘의 8개 추정 배치

지도 자료 © [OpenStreetMap 기여자](https://www.openstreetmap.org/copyright), ODbL. 위치 기준을 아래처럼 구분합니다. 국가유산청 실측 모형의 원본 형상과 별개로 게임 위치에는 추정 표시를 유지합니다.

| 대상 | 지도 대조 기준 |
| --- | --- |
| 외대문 | [170403782](https://www.openstreetmap.org/way/170403782) 면적 중심과 장축. 문을 통과하는 경로도 회전 |
| 어목욕청 및 정문 | [382428484](https://www.openstreetmap.org/way/382428484) 정문과 [170403783](https://www.openstreetmap.org/way/170403783) 서쪽 어목욕청을 구분해 배치. [궁능유적본부 관람코스](https://royal.khs.go.kr/ROYAL/contents/R701000000.do?schGroupCode=jms) 배치와 대조 |
| 망묘루, 공민왕신당 | [170403808](https://www.openstreetmap.org/way/170403808)의 긴 윤곽에 망묘루를 맞추고 동쪽에 신당의 간격을 추정. 지도 명칭과 개별 윤곽의 대응이 불확실함 |
| 전사청 남행각, 동행각, 본채 | [170403820](https://www.openstreetmap.org/way/170403820)의 남쪽, 동쪽, 북쪽 날개와 모형 폭을 기준으로 분리 배치 |
| 대문간채 | [382428462](https://www.openstreetmap.org/way/382428462) 동쪽 담장 안쪽에 폭과 통행 여유를 고려해 추정 배치. 별도 건물 윤곽 없음 |

### Terrain and entrance alignment

Spot heights and contours from Seoul Open Data Plaza OA-22241 (NGII 1:5,000, EPSG:5174) constrain two local vertical shifts and one wooded hill. The 10 m grid preserves existing courtyard relief. The tests separate 13 calibration points from 12 perimeter observations. The eight Jongmyo placements remain estimates. Oedaemun uses its own outline. The two primitives in the Jaegung scan now have separate transforms for the south gate and west bath. The portal mask follows the gate, and the existing mapped polygon provides collision at the bath. Other placements use parts of a shared outline or an adjacent wall. The screen captures and routes describe game access only.
