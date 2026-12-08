package com.example.booking.controller;

import com.example.booking.model.Appointment;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

@RestController
@RequestMapping("/api/appointments")
@CrossOrigin(origins = "*")
public class AppointmentController {

    private final List<Appointment> appointments = new ArrayList<>();
    private final AtomicLong idGenerator = new AtomicLong(1);

    @GetMapping
    public synchronized ResponseEntity<List<Appointment>> getAllAppointments() {
        List<Appointment> sorted = new ArrayList<>(appointments);
        sorted.sort(Comparator.comparing(Appointment::getAppointmentDate)
                .thenComparing(Appointment::getId));
        return ResponseEntity.ok(sorted);
    }

    @PostMapping
    public synchronized ResponseEntity<?> createAppointment(@RequestBody Appointment request) {
        if (isBlank(request.getFullName()) ||
            isBlank(request.getEmail()) ||
            isBlank(request.getServiceType()) ||
            request.getAppointmentDate() == null ||
            isBlank(request.getTimeSlot())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "All fields are required."));
        }

        if (request.getAppointmentDate().isBefore(LocalDate.now())) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("message", "Cannot book an appointment in the past."));
        }

        boolean isSlotTaken = appointments.stream().anyMatch(existing ->
                existing.getAppointmentDate().equals(request.getAppointmentDate()) &&
                existing.getTimeSlot().equalsIgnoreCase(request.getTimeSlot().trim())
        );

        if (isSlotTaken) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "This date and time slot is already booked. Please select another slot."));
        }

        Appointment saved = new Appointment(
                idGenerator.getAndIncrement(),
                request.getFullName().trim(),
                request.getEmail().trim(),
                request.getServiceType().trim(),
                request.getAppointmentDate(),
                request.getTimeSlot().trim()
        );
        appointments.add(saved);

        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @DeleteMapping("/{id}")
    public synchronized ResponseEntity<?> deleteAppointment(@PathVariable Long id) {
        boolean removed = appointments.removeIf(appointment -> appointment.getId().equals(id));

        if (!removed) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Appointment with ID " + id + " was not found."));
        }

        return ResponseEntity.ok(Map.of("message", "Appointment cancelled successfully."));
    }

    private boolean isBlank(String value) {
        return value == null || value.trim().isEmpty();
    }
}