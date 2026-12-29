const raw=await fetch('/catalog-data.json').then(r=>r.json());
export default raw;
