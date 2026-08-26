package com.aruclinic.service;

import com.aruclinic.dto.RegisterRequest;
import com.aruclinic.entity.User;

import java.util.List;
import java.util.Optional;

public interface UserService {
    User registerUser(RegisterRequest request);
    Optional<User> findByEmail(String email);
    Optional<User> findById(Long id);
    List<User> findAllUsers();
    User updateUser(Long id, User updatedUser);
    void deleteUser(Long id);
    void changePassword(String email, String oldPassword, String newPassword);
    void resetPassword(String email, String newPassword);
}
