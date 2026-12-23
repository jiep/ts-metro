# tsMetro

[![Netlify Status](https://api.netlify.com/api/v1/badges/7add0aa1-500e-4feb-8e9e-2b93146cacb6/deploy-status)](https://app.netlify.com/sites/ts-metro/deploys)

<p align="center">
  <img src="./docs/imgs/logo.png" alt="Logo">
  <p align="center">Web app that minimizes distance between Metro de Madrid stations</p>
</p>

## Demo

https://ts-metro.netlify.app

Routes minimize the graph's distance. The displayed journey time is an estimate based on
30 km/h for train travel plus the indicated walking times; it excludes waiting times and
ordinary transfers. Long-transfer distances and times are approximate. Walking between
platforms at the same station is added to the displayed total after the route is selected.

### Desktop view

<p align="center">
  <img alt="tsMetro screenshot for desktop" src="./docs/imgs/tsmetro-desktop.png">
</p>

### Mobile view

<p align="center">
  <img alt="tsMetro screenshot for mobile" src="./docs/imgs/tsmetro-mobile.png" width="50%">
</p>

## Project setup
```
npm install
```

### Compiles and hot-reloads for development
```
npm run dev
```

### Compiles and minifies for production
```
npm run build
```

### Run your unit tests
```
npm run test:unit
```

### Lints and fixes files
```
npm run lint
```

### Format files
```
npm run format
```

## Build with

* [Vue.js](https://vuejs.org)
* [Tailwind CSS](https://tailwindcss.com)

## References

* R. W. Floyd, "Algorithm 97: Shortest Path," Communications of the ACM, Vol. 5, No. 6, 1962, p. 345.
http://dx.doi.org/10.1145/367766.368168

## Credits

* Inspired by [JMetro](https://github.com/jiep/jMetro)
