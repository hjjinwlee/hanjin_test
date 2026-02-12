// server.js - 사업자번호 알고리즘 검증 & 상세주소 추가
const express = require('express');
const cors = require('cors');
const app = express();
const port = 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(__dirname)); 

// --- [DB] ---
let customerInfo = {
    bizName: '', phone: '', bizNo: '', contractId: '',
    // ★ 주소 필드 세분화
    zipCode: '', address: '', addressDetail: ''
};

let products = [];
let inbounds = [];
let orders = [];

// --- [유틸리티] 사업자번호 유효성 검증 함수 (국세청 알고리즘) ---
function checkBizID(bizID) {
    // 1. 기본 포맷 체크 (숫자 10자리)
    if (!bizID || !/^[0-9]{10}$/.test(bizID)) return false;

    // 2. 가중치 체크 (국세청 표준)
    const keys = [1, 3, 7, 1, 3, 7, 1, 3, 5];
    let sum = 0;
    const ids = bizID.split('').map(Number);
    const last = ids[9]; // 검증코드

    for (let i = 0; i < 9; i++) {
        sum += ids[i] * keys[i];
    }
    
    // 마지막 9번째 숫자에 5를 곱해서 10으로 나눈 몫을 더함
    sum += Math.floor((ids[8] * 5) / 10);
    
    // 합계를 10으로 나눈 나머지를 10에서 뺌
    let check = (10 - (sum % 10)) % 10;

    // 계산 결과가 마지막 자리 숫자와 같으면 유효
    return check === last;
}

// --- [API] ---

// 1. 고객 정보 API
app.get('/api/customer', (req, res) => res.json(customerInfo));
app.post('/api/customer', (req, res) => {
    customerInfo = req.body;
    console.log(`[Server] 고객정보 저장: ${customerInfo.bizName} / ${customerInfo.addressDetail}`);
    res.json({ success: true });
});

// 2. 사업자번호 검증 API (알고리즘 적용)
app.post('/api/validate-biz', (req, res) => {
    const { bizNo } = req.body;
    const isValid = checkBizID(bizNo); // 위에서 만든 함수 호출
    
    if(isValid) {
        // 실제 운영시에는 여기서 data.go.kr의 휴폐업 조회 API를 호출하여 '살아있는 사업자'인지 체크합니다.
        res.json({ valid: true, msg: '유효한 사업자번호입니다.' });
    } else {
        res.json({ valid: false, msg: '유효하지 않은 사업자번호입니다. (규칙 불일치)' });
    }
});

// 3. 기타 API (기존 유지)
app.get('/api/stats', (req, res) => res.json({prod: products.length, inbound: inbounds.length, order: orders.length}));
app.get('/api/products', (req, res) => res.json(products));
app.post('/api/products', (req, res) => { products.push({...req.body, id: Date.now()}); res.json({success:true}); });
app.get('/api/inbound', (req, res) => res.json(inbounds));
app.post('/api/inbound', (req, res) => { inbounds.push({...req.body, id: Date.now(), status:'입고대기'}); res.json({success:true}); });
app.get('/api/orders', (req, res) => res.json(orders));
app.post('/api/orders', (req, res) => { 
    orders.push({...req.body, id:"ORD-"+Date.now(), status:"출고접수"}); 
    console.log(`[nHanex] 주문수신: ${req.body.receiverName}`);
    res.json({success:true}); 
});
app.get('/api/finance', (req, res) => res.json([
    { date: '2026-02-01', total: 150000, inbound: 50000, packing: 20000, storage: 10000, outbound: 30000, delivery: 40000 }
]));

app.get('/', (req, res) => res.sendFile(__dirname + '/index.html'));
app.get('/admin', (req, res) => res.sendFile(__dirname + '/admin.html'));

app.listen(port, () => {
    console.log(`\n🚀 한진 원클릭 시스템 v2.0 가동 (http://localhost:${port})`);
});