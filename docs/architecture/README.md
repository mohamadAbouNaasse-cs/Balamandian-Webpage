# Expo visitor and APK distribution architecture

The static Vercel site uses a browser visitor token to reserve a synthetic account through Balamandian-API. The API owns reservation state and authorizes a short-lived download from private storage. On first sign-in, the Android app follows the existing identity verification path through Balamandian-API and SIS-API.

![Expo account reservation and APK distribution](14-demo-account-reservation-apk.svg)

[Reservation HTTP contract](https://github.com/alialnabulsi/Balamandian-API/blob/dev/docs/demo-reservations.md) · [System architecture and editable diagrams](https://github.com/alialnabulsi/Balamandian/tree/dev/Docs/architecture)
