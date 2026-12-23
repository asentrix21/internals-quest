## The idea

**Spring Boot Actuator** adds production endpoints to your app: is it healthy, what are its metrics, which beans and properties does it have, which loggers are at which level. You add `spring-boot-starter-actuator`, and auto-configuration registers a set of **endpoints** such as `health`, `info`, `metrics`, `env`, `beans`, `conditions`, `configprops`, `loggers`, `mappings`, `threaddump` and `heapdump`.

Two separate questions decide whether you can reach an endpoint:

- **Is it available?** The endpoint bean exists and is allowed to run. Most are on by default; `shutdown` is off.
- **Is it exposed?** Available endpoints are only reachable over a technology (HTTP or JMX) if they are in the exposure list. In Boot 3 the default is **only `health`**, over both HTTP and JMX.

So a fresh app answers `GET /actuator/health` with `{"status":"UP"}` and returns 404 for everything else until you opt in. (Before Boot 2.5 the HTTP default was `health` and `info`; before Boot 3.0, JMX exposed every endpoint.)

## How it works inside

An endpoint is a bean annotated `@Endpoint(id = "health")` with `@ReadOperation`, `@WriteOperation` and `@DeleteOperation` methods. Actuator's auto-configuration discovers these beans and maps each operation to a technology: for HTTP, `GET`, `POST` and `DELETE` on `/actuator/{id}` (base path `management.endpoints.web.base-path`). The same endpoint class serves HTTP and JMX; the endpoint itself knows nothing about MVC.

The health endpoint is a tree of **contributors**:

```text
GET /actuator/health
  HealthEndpoint
    for each HealthContributor bean (or each member of the group):
       db           DataSourceHealthIndicator   -> runs a connection validity check
       diskSpace    DiskSpaceHealthIndicator    -> free bytes vs threshold
       ping         always UP
       paymentGateway  your HealthIndicator
    StatusAggregator: worst status wins
       order: DOWN > OUT_OF_SERVICE > UP > UNKNOWN
    HttpCodeStatusMapper:
       DOWN, OUT_OF_SERVICE -> 503     UP, UNKNOWN -> 200
```

The contributor name is the bean name with a trailing `HealthIndicator` removed, so a bean called `paymentGatewayHealthIndicator` shows up as `paymentGateway`. Indicators for `db`, Redis, RabbitMQ, mail and others are auto-configured only when the matching bean exists, using the same conditions you saw in the auto-configuration level. Each can be turned off with `management.health.<name>.enabled=false`.

Indicators run **on every request** to the health endpoint. A slow downstream call makes your health check slow.

**Details** are hidden by default (`management.endpoint.health.show-details=never`), so callers only see the overall status. Use `when-authorized` with Spring Security, or `always` on a port that is not public.

**Groups and probes.** A health group is a named subset of contributors with its own settings, served at `/actuator/health/{group}`. Boot defines two for Kubernetes:

- `liveness` contains `livenessState`: is the process internally broken? A failure tells the platform to restart it.
- `readiness` contains `readinessState`: should it receive traffic? A failure removes it from the load balancer without restarting.

They are enabled automatically when Boot detects Kubernetes, or with `management.endpoint.health.probes.enabled=true`. Boot drives the states through `AvailabilityChangeEvent`: liveness becomes `CORRECT` once the context refreshes, and readiness becomes `ACCEPTING_TRAFFIC` after the `CommandLineRunner`s and `ApplicationRunner`s finish.

## Code you will write

```java
@Component
class PaymentGatewayHealthIndicator implements HealthIndicator {
    private final GatewayClient client;

    PaymentGatewayHealthIndicator(GatewayClient client) { this.client = client; }

    @Override
    public Health health() {
        try {
            Duration latency = client.ping(Duration.ofMillis(500));   // keep it fast, with a timeout
            return Health.up().withDetail("latencyMs", latency.toMillis()).build();
        } catch (Exception e) {
            return Health.down(e).build();
        }
    }
}
```

```text
# application.properties
management.endpoints.web.exposure.include=health,info,metrics,prometheus
management.endpoint.health.show-details=when-authorized
management.endpoint.health.probes.enabled=true
management.endpoint.health.group.readiness.include=readinessState,db
management.server.port=9090
```

`exclude` takes precedence over `include`, and `include=*` exposes everything, including `env` and `heapdump`. On a separate `management.server.port` you can keep the actuator off the public load balancer. For metrics, Micrometer is auto-configured too: `/actuator/metrics/http.server.requests` shows request timings, and adding `micrometer-registry-prometheus` adds the `prometheus` endpoint.

## Coming from Rails

| Rails | Spring Boot Actuator |
|---|---|
| `/up` (Rails 7.1 `Rails::HealthController`) | `/actuator/health` |
| A custom health controller that pings the DB | A `HealthIndicator` bean; `db` comes for free |
| `rails routes` | `/actuator/mappings` |
| `rails runner 'puts ENV'` / reading config | `/actuator/env`, `/actuator/configprops` |
| `Rails.logger.level = :debug` in a console | `POST /actuator/loggers/{name}` at run time |
| `yabeda` / StatsD instrumentation gems | Micrometer + `/actuator/metrics` |

Where the analogy breaks: Rails' `/up` only proves the app boots. Actuator health aggregates real dependency checks, maps the result to HTTP status codes, and splits liveness from readiness so the platform can react differently to each.

## Gotchas

- **Database in the liveness group.** If the DB goes down, every pod fails liveness and gets restarted, which does not fix the DB and adds a restart storm. Put external checks in readiness, or nowhere.
- **`exposure.include=*` on a public port** leaks `env`, `configprops` and `heapdump`, which can contain secrets and user data. Boot 3 masks `env` and `configprops` values by default (`show-values=never`), but a heap dump has everything.
- **Spring Security on the classpath.** With no `SecurityFilterChain` of your own, Boot's default secures everything and permits only the `health` endpoint. With your own chain, you must permit `/actuator/health/**` yourself.
- **Slow indicators** make the health endpoint time out and fail probes. Use short timeouts in every indicator.
- **Expecting details** in the default response. You get only `status` until you change `show-details`.

## Interview questions

- **Why does a new Boot 3 app return 404 for `/actuator/metrics`?** Only `health` is exposed over HTTP by default. Add it to `management.endpoints.web.exposure.include`.
- **How is the overall health status computed?** Every contributor reports a status and the aggregator picks the most severe, in the order `DOWN`, `OUT_OF_SERVICE`, `UP`, `UNKNOWN`. `DOWN` and `OUT_OF_SERVICE` map to HTTP 503.
- **What is the difference between liveness and readiness?** Liveness says whether the process should be restarted; readiness says whether it should receive traffic. External dependencies belong in readiness only.
- **How do you add a custom health check?** Register a `HealthIndicator` bean that returns `Health.up()` or `Health.down()` with details. Its name is the bean name minus `HealthIndicator`.
- **How do you keep actuator endpoints private?** Expose only what you need, run them on a separate `management.server.port`, and secure them with Spring Security.

## Try it

Add the actuator starter to a Boot 3 app and call `/actuator/health` and `/actuator/beans`. Then add a `HealthIndicator` returning `Health.outOfService().build()`, set `show-details=always`, and check the body and the HTTP status code (503). Finally enable probes and include your indicator in the readiness group: `/actuator/health/readiness` returns 503 while `/actuator/health/liveness` stays 200.
