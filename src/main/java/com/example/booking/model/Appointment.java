package com.example.booking.model;

import java.time.LocalDate;

public class Appointment {

    private Long id;
    private String fullName;
    private String email;
    private String serviceType;
    private LocalDate appointmentDate;
    private String timeSlot;

    public Appointment() {
    }

    public Appointment(Long id, String fullName, String email, String serviceType, LocalDate appointmentDate, String timeSlot) {
        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.serviceType = serviceType;
        this.appointmentDate = appointmentDate;
        this.timeSlot = timeSlot;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getServiceType() {
        return serviceType;
    }

    public void setServiceType(String serviceType) {
        this.serviceType = serviceType;
    }

    public LocalDate getAppointmentDate() {
        return appointmentDate;
    }

    public void setAppointmentDate(LocalDate appointmentDate) {
        this.appointmentDate = appointmentDate;
    }

    public String getTimeSlot() {
        return timeSlot;
    }

    public void setTimeSlot(String timeSlot) {
        this.timeSlot = timeSlot;
    }
}