package com.dbtraining.reconx.controller;

import com.dbtraining.reconx.dto.PagedResponse;
import com.dbtraining.reconx.dto.TradeMapper;
import com.dbtraining.reconx.dto.TradeRequest;
import com.dbtraining.reconx.dto.TradeResponse;
import com.dbtraining.reconx.repository.entity.Trade;
import com.dbtraining.reconx.service.TradeService;
import com.dbtraining.reconx.service.TradeStreamBroadcaster;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.net.URI;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * ============================================================================
 * TICKET-ADV063-ADV067 — TradeController (full CRUD + filterable list)
 * TICKET-ADV080 — API versioning: every endpoint under /v1/
 *
 * Combined with the /api context-path from application.yml, full URLs are
 * /api/v1/trades, /api/v1/trades/{id} etc.
 * ============================================================================
 */
@RestController
@RequestMapping("/v1/trades")
@Tag(name = "trades", description = "Trade CRUD and search")
@SecurityRequirement(name = "bearerAuth")
public class TradeController {

    private final TradeService service;
    private final TradeMapper mapper;
    private final TradeStreamBroadcaster broadcaster;

    public TradeController(TradeService service, TradeMapper mapper, TradeStreamBroadcaster broadcaster) {
        this.service = service;
        this.mapper = mapper;
        this.broadcaster = broadcaster;
    }

    @GetMapping
    @Operation(summary = "List trades — paginated, filterable, sortable")
    public PagedResponse<TradeResponse> list(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long counterpartyId,
            @PageableDefault(size = 20, sort = "tradeDate", direction = Sort.Direction.DESC) Pageable pageable) {
        // TODO(TICKET-ADV063): delegate to service.list(from, to, status, counterpartyId, pageable)
        //   and wrap the resulting Page<Trade> via PagedResponse.from(page, mapper::toResponse).
        //   For Day 1 return an empty PagedResponse so the React grid renders
        //   "no trades match" while the JPA + Specifications work is still pending.
        // return new PagedResponse<>(List.of(), 0, 20, 0, 0);
        Page<Trade> page = service.list(from, to, status, counterpartyId, pageable);
        return PagedResponse.from(page, mapper::toResponse);
    }

    @PostMapping
    @Operation(summary = "Create a trade")
    public ResponseEntity<TradeResponse> create(@Valid @RequestBody TradeRequest req,
                                                @AuthenticationPrincipal Object principal) {
        // TODO(TICKET-ADV064): call service.create(req, actor), build a Location
        //   header at /api/v1/trades/{id}, and return 201 Created with the
        //   mapped TradeResponse body.
        // throw new UnsupportedOperationException("TICKET-ADV064");
        String actor = principal != null ? principal.toString() : "anonymous";
        Trade saved = service.create(req, actor);
        URI location = URI.create("/api/v1/trades/" + saved.getId());
        return ResponseEntity.created(location).body(mapper.toResponse(saved));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Full update of a trade")
    public TradeResponse update(@PathVariable Long id, @Valid @RequestBody TradeRequest req,
                                @AuthenticationPrincipal Object principal) {
        // TODO(TICKET-ADV065): delegate to service.update(id, req, actor) and
        //   map the updated entity through mapper.toResponse.
        // throw new UnsupportedOperationException("TICKET-ADV065");
        String actor = principal != null ? principal.toString() : "anonymous";
        return mapper.toResponse(service.update(id, req, actor));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Update only the status field")
    public TradeResponse updateStatus(@PathVariable Long id,
                                      @RequestBody Map<String, String> body,
                                      @AuthenticationPrincipal Object principal) {
        // TODO(TICKET-ADV066): read body.get("status") and call
        //   service.updateStatus(id, status, actor). Return mapper.toResponse(saved).
        // throw new UnsupportedOperationException("TICKET-ADV066");
        String actor = principal != null ? principal.toString() : "anonymous";
        String status = body.get("status");
        return mapper.toResponse(service.updateStatus(id, status, actor));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Soft delete (sets deleted_at)")
    public ResponseEntity<Void> delete(@PathVariable Long id,
                                       @AuthenticationPrincipal Object principal) {
        // TODO(TICKET-ADV067): service.softDelete(id, actor); return 204 No Content.
        // throw new UnsupportedOperationException("TICKET-ADV067");
        String actor = principal != null ? principal.toString() : "anonymous";
        service.softDelete(id, actor);
        return ResponseEntity.noContent().build();
    }

    // ADV143 — SSE bridge: streams live trade events to connected React clients.
    // EventSource can't send custom headers so auth is handled via the JWT filter's
    // query-param fallback (?token=<jwt>) added in JwtAuthenticationFilter.
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    @Operation(summary = "SSE stream of live trade events")
    public SseEmitter stream(
            @RequestParam(required = false) LocalDate from,
            @RequestParam(required = false) LocalDate to,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) Long counterpartyId,
            @PageableDefault(size = 20, sort = "tradeDate", direction = Sort.Direction.DESC) Pageable pageable) {

        SseEmitter emitter = broadcaster.register();

        // Send recent trades as the initial burst so the dashboard isn't empty on connect.
        try {
            Page<Trade> page = service.list(from, to, status, counterpartyId, pageable);
            for (Trade t : page.getContent()) {
                emitter.send(SseEmitter.event().data(mapper.toResponse(t)));
            }
        } catch (IOException e) {
            emitter.completeWithError(e);
        }

        return emitter;
    }
}
