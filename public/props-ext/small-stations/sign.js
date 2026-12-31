// 역사 이름판 그림: 흰 바탕에 남색 띠, 역 이름과 영문. 글꼴과 색은 일반적인 것이고 운영사 표지를 본뜨지 않는다. 맨 아래 1/8은 흰 칸(색만 쓰는 면)
import { signTitle } from './data.js';
export const SIZE = [512, 128];
const KO = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
export function paintSign(c, name, en) {
  const [W, H] = SIZE, h = H * 7 / 8; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.fillStyle = '#f7f8f8'; c.fillRect(0, 0, W, h); c.fillStyle = '#1d3f72'; c.fillRect(0, 0, W, 9); c.fillRect(0, h - 9, W, 9);
  const title = signTitle(name);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#15283f'; c.font = `800 58px ${KO}`; c.fillText(title + '역', W / 2, title.includes('(') ? 42 : h * .42, W - 40); c.font = `600 21px ${KO}`; c.fillStyle = '#44566b'; c.fillText(en + ' Station', W / 2, h * .8, W - 40);
}
