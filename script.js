// --- KHỞI TẠO DỮ LIỆU ---
let rooms = JSON.parse(localStorage.getItem('homestay_rooms')) || Array.from({length: 10}, (_, i) => ({
    id: `R${i+1}`,
    status: 'empty',
    guestName: '',
    checkInTime: null,
    checkOutTime: null
}));

let bookings = JSON.parse(localStorage.getItem('homestay_bookings')) || [];

// --- TIỆN ÍCH ---
const save = () => {
    localStorage.setItem('homestay_rooms', JSON.stringify(rooms));
    localStorage.setItem('homestay_bookings', JSON.stringify(bookings));
};

const getTodayStr = () => new Date().toISOString().split('T')[0];

function calcNights(cin, cout) {
    const diff = new Date(cout) - new Date(cin);
    const nights = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return nights > 0 ? nights : 1; // Tối thiểu 1 đêm
}

// --- ĐIỀU HƯỚNG TAB ---
function switchTab(tab) {
    const sections = ['sec-booking', 'sec-rooms', 'sec-reports'];
    const buttons = ['btn-booking', 'btn-rooms', 'btn-reports'];
    
    sections.forEach(s => document.getElementById(s).classList.add('hidden'));
    buttons.forEach(b => document.getElementById(b).className = 'flex-1 py-4 text-center text-slate-500');

    document.getElementById(`sec-${tab}`).classList.remove('hidden');
    document.getElementById(`btn-${tab}`).className = 'flex-1 py-4 text-center tab-active';

    if(tab === 'rooms') renderRooms();
    if(tab === 'reports') renderReports();
}

// --- QUẢN LÝ ĐẶT PHÒNG ---
function addBooking() {
    const name = document.getElementById('bk-name').value;
    const phone = document.getElementById('bk-phone').value;
    const cin = document.getElementById('bk-in').value;
    const cout = document.getElementById('bk-out').value;
    const source = document.getElementById('bk-source').value;

    if(!name || !cin || !cout) {
        alert("Vui lòng nhập đầy đủ Tên khách và Ngày lưu trú!");
        return;
    }

    bookings.push({ name, phone, checkIn: cin, checkOut: cout, source });
    save();
    alert("Đã thêm booking thành công!");
    
    // Reset form
    document.getElementById('bk-name').value = '';
    document.getElementById('bk-phone').value = '';
    switchTab('reports');
}

// --- HIỂN THỊ SƠ ĐỒ PHÒNG ---
function renderRooms() {
    const grid = document.getElementById('room-grid');
    const today = getTodayStr();
    grid.innerHTML = '';

    rooms.forEach(r => {
        let tag = '';
        let cardColor = "border-emerald-500 bg-white shadow-emerald-50";
        let statusText = "Sẵn sàng";
        
        // Logic tìm khách sắp check-in hôm nay
        const hasBookingToday = bookings.find(b => b.checkIn === today);

        if(r.status === 'occupied') {
            cardColor = "border-red-500 bg-white shadow-red-50";
            statusText = "Đang có khách";
            if(r.checkOutTime === today) tag = '<span class="status-tag bg-orange-100 text-orange-600">Trả hôm nay</span>';
        } else if(r.status === 'cleaning') {
            cardColor = "border-yellow-400 bg-yellow-50";
            statusText = "Đang dọn phòng";
        } else {
            if(hasBookingToday) tag = '<span class="status-tag bg-indigo-100 text-indigo-600">Có lịch Check-in</span>';
        }

        grid.innerHTML += `
            <div onclick="openModal('${r.id}')" class="room-card border-l-8 p-5 cursor-pointer shadow-sm ${cardColor}">
                <div class="flex justify-between items-start mb-4">
                    <h3 class="text-3xl font-black text-slate-700">${r.id}</h3>
                    ${tag}
                </div>
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">${statusText}</p>
                <p class="font-bold text-slate-600 truncate mt-1">${r.guestName || '---'}</p>
            </div>
        `;
    });
}

// --- MODAL & ACTIONS ---
function openModal(id) {
    const room = rooms.find(r => r.id === id);
    const body = document.getElementById('m-body');
    const footer = document.getElementById('m-footer');
    document.getElementById('m-title').innerText = `Phòng ${id}`;
    document.getElementById('modal-overlay').classList.remove('hidden');

    if(room.status === 'empty') {
        body.innerHTML = `
            <div>
                <label class="label-title">Tên khách nhận phòng</label>
                <input type="text" id="m-guest" class="input-field" placeholder="Nhập tên...">
            </div>
            <div>
                <label class="label-title">Dự kiến ngày trả</label>
                <input type="date" id="m-out" value="${getTodayStr()}" class="input-field">
            </div>`;
        footer.innerHTML = `<button onclick="closeModal()" class="px-4 py-2 font-bold">Hủy</button>
                           <button onclick="doCheckIn('${id}')" class="bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold">NHẬN PHÒNG</button>`;
    } else if(room.status === 'occupied') {
        body.innerHTML = `
            <div class="text-center">
                <p class="text-slate-500">Khách đang ở</p>
                <h4 class="text-2xl font-bold">${room.guestName}</h4>
                <p class="mt-2 text-sm">Ngày vào: ${room.checkInTime}</p>
                <p class="text-sm">Ngày ra dự kiến: ${room.checkOutTime}</p>
            </div>`;
        footer.innerHTML = `<button onclick="doCheckOut('${id}')" class="bg-red-500 text-white px-6 py-2 rounded-xl font-bold w-full text-center">TRẢ PHÒNG & DỌN DẸP</button>`;
    } else {
        body.innerHTML = `<div class="text-center py-4"><i class="fas fa-broom text-4xl text-yellow-400 mb-2"></i><p>Phòng đã dọn dẹp xong?</p></div>`;
        footer.innerHTML = `<button onclick="doCleaned('${id}')" class="bg-emerald-600 text-white px-6 py-2 rounded-xl font-bold w-full">SẴN SÀNG ĐÓN KHÁCH</button>`;
    }
}

function doCheckIn(id) {
    const r = rooms.find(room => room.id === id);
    const name = document.getElementById('m-guest').value || 'Khách vãng lai';
    const cout = document.getElementById('m-out').value;
    
    r.status = 'occupied';
    r.guestName = name;
    r.checkInTime = getTodayStr();
    r.checkOutTime = cout;
    
    // Tự động lưu vào báo cáo
    bookings.push({ name, phone: 'Trực tiếp', checkIn: r.checkInTime, checkOut: cout, source: 'Trực tiếp' });
    
    save(); closeModal(); renderRooms();
}

function doCheckOut(id) { rooms.find(r => r.id === id).status = 'cleaning'; save(); closeModal(); renderRooms(); }
function doCleaned(id) { 
    const r = rooms.find(r => r.id === id);
    r.status = 'empty'; r.guestName = ''; r.checkInTime = null; r.checkOutTime = null;
    save(); closeModal(); renderRooms(); 
}

function closeModal() { document.getElementById('modal-overlay').classList.add('hidden'); }

// --- BÁO CÁO ---
function renderReports() {
    const r7 = document.getElementById('rpt-7days');
    const rm = document.getElementById('rpt-month');
    const today = new Date();
    const next7 = new Date(); next7.setDate(today.getDate() + 7);
    
    r7.innerHTML = ''; rm.innerHTML = '';

    // Báo cáo 7 ngày
    bookings.filter(b => {
        const d = new Date(b.checkIn);
        return d >= today && d <= next7;
    }).sort((a,b) => new Date(a.checkIn) - new Date(b.checkIn)).forEach(b => {
        r7.innerHTML += `
            <tr class="border-b">
                <td class="p-4 font-bold text-indigo-700">${b.name}</td>
                <td>${b.phone}</td>
                <td class="text-xs">${b.checkIn} → ${b.checkOut}</td>
                <td class="font-bold text-center">${calcNights(b.checkIn, b.checkOut)}</td>
            </tr>`;
    });

    // Báo cáo tháng
    const monthVal = document.getElementById('rpt-month-filter').value;
    bookings.filter(b => b.checkIn.startsWith(monthVal)).forEach(b => {
        rm.innerHTML += `
            <tr class="border-b hover:bg-slate-50">
                <td class="p-4 font-bold">${b.name}</td>
                <td class="text-xs">${b.checkIn} → ${b.checkOut}</td>
                <td><span class="status-tag bg-slate-100 text-slate-600">${b.source}</span></td>
                <td class="font-bold text-center">${calcNights(b.checkIn, b.checkOut)}</td>
            </tr>`;
    });
}

// Khởi tạo filter tháng cho báo cáo
const filter = document.getElementById('rpt-month-filter');
for(let i=0; i<6; i++) {
    let d = new Date(); d.setMonth(d.getMonth() - i);
    let val = d.toISOString().substring(0, 7);
    filter.innerHTML += `<option value="${val}">Tháng ${d.getMonth()+1}/${d.getFullYear()}</option>`;
}

setInterval(() => {
    document.getElementById('current-time').innerText = new Date().toLocaleString('vi-VN');
}, 1000);

// Khởi chạy mặc định
switchTab('booking');