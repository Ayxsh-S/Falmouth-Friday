export const price = (event) => 
    new Intl.NumberFormat('en-GB', { style: 'currency', currency: event.currency }).format(event.pricePence/100);