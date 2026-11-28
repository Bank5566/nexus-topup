# NEXUS TOPUP — ວິທີເປີດໃຊ້

## ມີຫຍັງແດ່
- ໜ້າຮ້ານສຳລັບລູກຄ້າ, ເລືອກເກມ/ແພັກເກດ, ສ້າງອໍເດີ
- ຊຳລະຜ່ານ BCEL One QR ຫຼື ໂອນທະນາຄານ (ແບບກວດດ້ວຍຄົນ)
- ອັບໂຫຼດຫຼັກຖານການຊຳລະ
- ກວດສະຖານະອໍເດີ
- Admin ກວດອໍເດີ ແລະປ່ຽນສະຖານະ

## ເປີດໃນຄອມພິວເຕີ/ເຊີເວີ
1. ຕິດຕັ້ງ Node.js 18 ຂຶ້ນໄປ.
2. ແຕກ ZIP ແລ້ວເປີດ Terminal ໃນໂຟນເດີ.
3. ສັ່ງ `npm install`
4. ສຳເນົາ `.env.example` ເປັນ `.env` ແລະປ່ຽນ `SESSION_SECRET`, `ADMIN_PASSWORD`, ຊື່ບັນຊີ ແລະເລກບັນຊີໃຫ້ຖືກຕ້ອງ.
5. ວາງຮູບ BCEL One QR ທີ່ທະນາຄານອອກໃຫ້ໃນ `public/bcel-qr.png`.
6. ສັ່ງ `npm start` ແລ້ວເຂົ້າ `http://localhost:3000`
7. Admin: `http://localhost:3000/admin.html`

## ກ່ອນເປີດຂາຍຈິງ
- ຕ້ອງ deploy ໃສ່ hosting ທີ່ມີ HTTPS ແລະ persistent disk.
- ປ່ຽນລະຫັດ Admin ແລະ SESSION_SECRET ໃຫ້ແຂງແຮງ.
- ຕ້ອງໃຊ້ QR ແລະຂໍ້ມູນບັນຊີທີ່ຖືກຕ້ອງຈາກ BCEL/ເຈົ້າຂອງບັນຊີ.
- ເວີຊັນນີ້ບໍ່ໄດ້ຢືນຢັນເງິນເຂົ້າອັດຕະໂນມັດ. Admin ຕ້ອງກວດຍອດໃນ BCEL ກ່ອນກົດ Paid.
- ການສົ່ງເພັດ/UC ຍັງເປັນຂັ້ນຕອນຄົນເຮັດ. ຕ້ອງຕິດຕໍ່ supplier ແລະເຊື່ອມ API ທາງການ ຖ້າຕ້ອງການ auto top-up.
- ລາຄາຕົວຢ່າງໃນລະບົບຕ້ອງປັບກ່ອນຂາຍຈິງ.
- ການອັບໂຫຼດໃຊ້ MIME type/ຂະໜາດຈຳກັດ; ກ່ອນເປີດ public ແນະນຳເພີ່ມ malware scanning, CSRF protection, backup, logging ແລະການຈຳກັດສິດ Admin ໃຫ້ລະອຽດ.
