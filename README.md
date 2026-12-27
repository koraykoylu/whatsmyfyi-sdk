# @whatsmyfyi/sdk

[![npm version](https://img.shields.io/npm/v/@whatsmyfyi/sdk)](https://www.npmjs.com/package/@whatsmyfyi/sdk)
[![CI](https://github.com/koraykoylu/whatsmyfyi-sdk/actions/workflows/ci.yml/badge.svg)](https://github.com/koraykoylu/whatsmyfyi-sdk/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@whatsmyfyi/sdk)](./LICENSE)

Official TypeScript SDK for the [whatsmy.fyi](https://whatsmy.fyi) IP API.

Get your public IP, geolocation, ASN, and timezone data in one typed call.
You need an API key, and it's free: [sign up](https://whatsmy.fyi/signup) and
you get 10,000 requests/day.

```typescript
import { WhatsMyFyi } from '@whatsmyfyi/sdk'

const client = new WhatsMyFyi({ apiKey: 'wmf_your_key' })
const ip = await client.ip.address()  // "203.0.113.42"
```

> **Upgrading from 0.2.x?** Keyless mode is gone. `address()` without an API key
> now throws `missing_api_key`, because the keyless `/ip` endpoint it used has
> been retired. Pass a free key and the rest of your code stays the same.

## Installation

```bash
npm install @whatsmyfyi/sdk
```

Works in Node.js (≥18), Deno, Bun, Cloudflare Workers, and the browser.
Zero dependencies — it's a thin, typed wrapper around `fetch`.

## Usage

`lookup()` returns the full response: city, country, coordinates, timezone, ASN,
ISP, currency, and more. The other methods return just the part you need.

```typescript
const client = new WhatsMyFyi({ apiKey: 'wmf_your_key' })

// Full response
const data = await client.ip.lookup()
data.ip        // "203.0.113.42"
data.city      // "Amsterdam"
data.country   // "NL"
data.asn       // 13335
data.timezone  // "Europe/Amsterdam"

// Or just the part you need
const ip       = await client.ip.address()   // "203.0.113.42"
const location = await client.ip.location()  // { city, country, countryCode, lat, lng }
const org      = await client.ip.org()       // { asn, name }
```

## Error handling

Every API error becomes a typed `WhatsMyFyiError` with the server's error code:

```typescript
import { WhatsMyFyi, WhatsMyFyiError } from '@whatsmyfyi/sdk'

try {
  const data = await client.ip.lookup()
} catch (err) {
  if (err instanceof WhatsMyFyiError) {
    err.code    // "missing_api_key", "invalid_api_key", "rate_limit_exceeded", ...
    err.status  // HTTP status code
    err.message // human-readable explanation
  }
}
```

Calling any method without an API key throws `missing_api_key` (status 401)
without sending a request.

5xx responses are retried automatically (3 attempts, exponential backoff).

## Don't need an SDK?

Honestly, for many cases you don't. The API is one HTTP call:

```bash
curl https://whatsmy.fyi/api/v1/ip -H "Authorization: Bearer wmf_your_key"
```

The SDK earns its place when you want types, retries, and structured errors.

## About the API

- **Runs on Cloudflare's edge** in 300+ cities — IP data comes from the request
  itself, not from an external geolocation database lookup.
- **Zero logs.** We process your IP to return it to you and store nothing.
  The [privacy policy](https://whatsmy.fyi/privacy) is short because there's
  nothing to disclose.
- **Free tier is the product**, not a trial: 10,000 requests/day per key,
  commercial use allowed. [Enterprise](https://whatsmy.fyi/enterprise) exists
  for custom limits and SLAs.
- Full reference: [whatsmy.fyi/docs](https://whatsmy.fyi/docs) ·
  [OpenAPI 3.1 spec](https://whatsmy.fyi/openapi.json) ·
  [how we compare to other IP APIs](https://whatsmy.fyi/compare)

## Contributing

Issues and pull requests are welcome — and they get answered. See
[CONTRIBUTING.md](./CONTRIBUTING.md).

## License

[MIT](./LICENSE) — built by [Koray Köylü](https://gravatar.com/koraykoylu) at
[whatsmy.fyi](https://whatsmy.fyi).
