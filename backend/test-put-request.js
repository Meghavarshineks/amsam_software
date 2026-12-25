const axios = require('axios');

async function test() {
  const payload = {
    date: '2026-08-09',
    customerId: 3,
    classification: 'JV',
    freightRate: 9,
    unloadingRate: 0,
    vehicleNo: 'TN36MV5656',
    remarks: '',
    despatchFrom: 'PPY ',
    salespersonId: 1,
    items: [
      { brand: 'UltraTech', type: 'PPC', qtyBags: 90, rate: 396 },
      { brand: 'UltraTech', type: 'PPC', qtyBags: 70, rate: 400 }
    ]
  };

  try {
    const res = await axios.put('http://localhost:3001/api/sales/3', payload, {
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
