package com.dineease.auth;

import com.dineease.user.UserRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthUserService implements UserDetailsService {

    private final UserRepository users;

    public AuthUserService(UserRepository users) {
        this.users = users;
    }

    @Override
    @Transactional(readOnly = true, noRollbackFor = UsernameNotFoundException.class)
    public UserDetails loadUserByUsername(String email) {
        return users.findByEmailIgnoreCase(email.trim())
                .map(AuthUser::new)
                .orElseThrow(() -> new UsernameNotFoundException("No account for " + email));
    }
}
