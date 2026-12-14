export const categories = [
  { name: 'Ăn uống', icon: 'food', color: 'green' },
  { name: 'Cà phê', icon: 'coffee', color: 'orange' },
  { name: 'Vui chơi', icon: 'game', color: 'blue' },
  { name: 'Tham quan', icon: 'tree', color: 'lime' },
  { name: 'Sự kiện', icon: 'photo', color: 'purple' },
  { name: 'Khác', icon: 'more', color: 'ink' },
] as const

export const places = [
  {
    id: 'haven', name: 'The Haven Coffee', image: 'cafe', category: 'Cà phê', district: 'Ba Đình',
    rating: '4,8', reviews: '532', price: '50.000 – 100.000đ', maxPrice: 100000,
    tag: 'Không gian thư giãn', tagIcon: 'leaf', tone: 'green',
    description: 'Quán cà phê có nhiều cây xanh và bàn cạnh cửa kính nhìn ra vườn. Phù hợp để trò chuyện hoặc làm việc.',
  },
  {
    id: 'ba-toa', name: 'Lẩu Bò Ba Toa', image: 'hotpot', category: 'Ăn uống', district: 'Cầu Giấy',
    rating: '4,7', reviews: '1.209', price: '150.000 – 250.000đ', maxPrice: 250000,
    tag: 'Được yêu thích', tagIcon: 'flame', tone: 'warm',
    description: 'Một gợi ý cho bữa tối cùng bạn bè với nồi lẩu bò nóng, rau và các món ăn kèm.',
  },
  {
    id: 'bowling', name: 'Bowling City', image: 'bowling', category: 'Vui chơi', district: 'Thanh Xuân',
    rating: '4,6', reviews: '843', price: '100.000 – 200.000đ', maxPrice: 200000,
    tag: 'Hợp nhóm bạn', tagIcon: 'game', tone: 'cool',
    description: 'Không gian bowling trong nhà với các đường ném dưới ánh đèn neon, dành cho những buổi đi chơi theo nhóm.',
  },
  {
    id: 'hoan-kiem', name: 'Hồ Hoàn Kiếm', image: 'lake', category: 'Tham quan', district: 'Hoàn Kiếm',
    rating: '4,9', reviews: '3.118', price: 'Miễn phí', maxPrice: 0,
    tag: 'Không gian ngoài trời', tagIcon: 'leaf', tone: 'green',
    description: 'Đi dạo quanh hồ, ngắm Tháp Rùa và chụp ảnh bên hàng cây ở trung tâm Hà Nội.',
  },
] as const

export type Place = typeof places[number]
export type PlaceId = Place['id']

export const trendingPlans = [
  {
    title: 'Food tour Quận 1 cuối tuần', image: 'sunset', members: 12, date: 'Thứ 7, 14/12', location: 'Quận 1, TP.HCM',
    itinerary: '17h gặp nhau ở phố đi bộ Nguyễn Huệ, đi ăn bánh mì và phá lấu, sau đó ngắm thành phố từ quán cà phê sân thượng.',
  },
  {
    title: 'Cà phê view đồi – Đà Lạt mini', image: 'hills', members: 28, date: 'CN, 15/12', location: 'Ba Vì, Hà Nội',
    itinerary: '6h30 xuất phát từ Mỹ Đình. Cả nhóm ăn sáng, uống cà phê nhìn ra đồi, chụp ảnh và trở về Hà Nội lúc 15h.',
  },
  {
    title: 'Xem phim & ăn tối thứ 7', image: 'cinema', members: 15, date: 'Thứ 7, 14/12', location: 'Cầu Giấy, Hà Nội',
    itinerary: '18h gặp nhau tại trung tâm thương mại để ăn tối. Cả nhóm xem suất chiếu 20h và cùng bàn về bộ phim sau khi ra rạp.',
  },
  {
    title: 'Team Building Hạ Long', image: 'beach', members: 32, date: '21 – 22/12', location: 'Hạ Long, Quảng Ninh',
    itinerary: 'Ngày đầu chơi trò chơi đồng đội trên bãi biển Bãi Cháy và ăn tối cùng nhau. Sáng hôm sau đi tham quan vịnh, chiều về Hà Nội.',
  },
  {
    title: 'Dạo quanh Hồ Hoàn Kiếm', image: 'lake', members: 10, date: 'CN, 22/12', location: 'Hoàn Kiếm, Hà Nội',
    itinerary: '7h gặp tại đài phun nước Đông Kinh Nghĩa Thục, đi bộ một vòng hồ và ghé phố cổ ăn sáng.',
  },
  {
    title: 'Hẹn nhau ở The Haven Coffee', image: 'cafe', members: 8, date: 'Thứ 7, 21/12', location: 'Ba Đình, Hà Nội',
    itinerary: '9h gặp tại quán, mỗi người mang theo một cuốn sách yêu thích để chia sẻ và đổi sách với cả nhóm.',
  },
  {
    title: 'Thi đấu bowling theo đội', image: 'bowling', members: 16, date: 'Thứ 7, 28/12', location: 'Thanh Xuân, Hà Nội',
    itinerary: '15h tập trung ở Bowling City, chia bốn đội và chơi hai lượt. Đội thắng chọn quán ăn tối cho cả nhóm.',
  },
  {
    title: 'Lẩu bò tất niên cùng hội bạn', image: 'hotpot', members: 9, date: 'CN, 29/12', location: 'Cầu Giấy, Hà Nội',
    itinerary: '18h30 gặp tại Lẩu Bò Ba Toa, cùng ăn tối và trao quà cuối năm.',
  },
] as const

export function photoPath(image: Place['image'] | 'friends') {
  return `${import.meta.env.BASE_URL}images/home/${image}.jpg`
}

export const reviews = [
  {
    id: 'minh-anh', name: 'Minh Anh', age: '2 ngày trước', rating: '5,0', place: places[3], avatar: 'minh',
    quote: 'Chiều cuối tuần dạo quanh Hồ Hoàn Kiếm rất chill, không khí trong lành và nhiều góc chụp ảnh đẹp!',
  },
  {
    id: 'quang-huy', name: 'Quang Huy', age: '3 ngày trước', rating: '4,8', place: places[0], avatar: 'quang',
    quote: 'The Haven Coffee có không gian xanh, đồ uống ngon và giá hợp lý. Rất hợp để ngồi làm việc hoặc hẹn bạn bè.',
  },
  {
    id: 'bao-ngoc', name: 'Bảo Ngọc', age: '4 ngày trước', rating: '4,7', place: places[2], avatar: 'bao',
    quote: 'Bowling City rất vui, không gian hiện đại, phù hợp để đi cùng nhóm bạn. Chắc chắn sẽ quay lại!',
  },
] as const

export const steps = [
  { title: 'Khám phá địa điểm', description: 'Tìm địa điểm phù hợp', icon: 'pinFill', tone: 'green' },
  { title: 'Tạo nhóm & mời bạn', description: 'Rủ bạn bè cùng tham gia', icon: 'group', tone: 'blue' },
  { title: 'Cùng nhau bình chọn', description: 'Lựa chọn địa điểm yêu thích', icon: 'vote', tone: 'orange' },
  { title: 'Chốt kế hoạch', description: 'Lên lịch và sẵn sàng trải nghiệm', icon: 'calendar', tone: 'pink' },
] as const
