const axios = require('axios');

async function test() {
  const payload = {
    key: '3-1',
    saleId: 3,
    entryNo: 'JV/2026/07/S003',
    date: '2026-08-09',
    customer: 'Test Customer',
    brand: 'UltraTech',
    type: 'PPC',
    qtyBags: 90,
    qtyTons: 4.5,
    rate: 396,
    amount: 35640,
    invoiceTotal: 63640,
    classification: 'JV',
    paymentType: 'Credit',
    vehicleNo: 'TN36MV5656',
    remarks: '',
    despatchFrom: 'PPY ',
    freightRate: 9,
    unloadingRate: 0,
    salespersonId: 1,
    salespersonName: 'Salesperson 1',
    addedBy: 'adminMV',
    status: 'Paid',
    customerId: 3
  };

  try {
    const res = await axios.put('http://localhost:3001/api/sales/3-1', payload, {
      headers: { 'x-user-username': 'adminMV' }
    });
    console.log("Success! Response status:", res.status);
    console.log("Response data:", JSON.stringify(res.data, null, 2));
  } catch (err) {
    console.error("Error! Status:", err.response?.status);
    console.error("Response error:", JSON.stringify(err.response?.data, null, 2));
  }
}

test();
