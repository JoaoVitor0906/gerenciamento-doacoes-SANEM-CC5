package com.sanem;

import com.sanem.model.dto.ChangePasswordRequestDTO;
import com.sanem.model.dto.AppUserDTO;
import com.sanem.model.dto.AppUserProfileUpdateDTO;
import com.sanem.model.dto.AppUserProfileUpdateResponseDTO;
import com.sanem.model.entity.AppUser;
import com.sanem.model.entity.Profile;
import com.sanem.mapper.AppUserCreateMapper;
import com.sanem.mapper.AppUserDTOMapper;
import com.sanem.mapper.AppUserUpdateMapper;
import com.sanem.repository.AppUserRepository;
import com.sanem.service.AppUserService;
import com.sanem.service.AuthService;
import com.sanem.security.JwtService;
import com.sanem.model.dto.ProfileDTO;
import com.sanem.model.enums.Status;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AppUserServicePasswordTest {

    @Mock
    private AppUserRepository appUserRepository;

    @Mock
    private AppUserCreateMapper appUserCreateMapper;

    @Mock
    private AppUserDTOMapper appUserDTOMapper;

    @Mock
    private AppUserUpdateMapper appUserUpdateMapper;

    @Mock
    private AuthService authService;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AppUserService appUserService;

    private AppUser buildUser() {
        AppUser user = new AppUser();
        user.setUserId(1L);
        user.setName("Maria Silva");
        user.setLogin("maria");
        user.setEmail("maria@sanem.org");
        user.setPasswordHash("hashed-old");
        user.setStatus(Status.ACTIVE);
        return user;
    }

    @Test
    @DisplayName("getCurrentUserProfile deve retornar DTO do usuário autenticado")
    void testGetCurrentUserProfile() {
        AppUser user = buildUser();
        AppUserDTO expectedDto = new AppUserDTO(
                1L, "Maria Silva", "maria", "maria@sanem.org", Status.ACTIVE,
                new ProfileDTO(2L, "Attendant", "Atendente")
        );

        when(authService.getCurrentUser()).thenReturn(user);
        when(appUserDTOMapper.convert(user)).thenReturn(expectedDto);

        AppUserDTO result = appUserService.getCurrentUserProfile();

        assertNotNull(result);
        assertEquals("maria@sanem.org", result.email());
        verify(authService, times(1)).getCurrentUser();
    }

    @Test
    @DisplayName("updateCurrentUserProfile atualiza dados pessoais sem alterar perfil ou status e renova token")
    void testUpdateCurrentUserProfile() {
        AppUser user = buildUser();
        Profile profile = new Profile(2L, "Attendant", "Atendente", null);
        user.setProfile(profile);
        AppUserProfileUpdateDTO update = new AppUserProfileUpdateDTO(
                "  Maria Silva Souza  ",
                "  maria.souza  ",
                "  maria.souza@sanem.org  "
        );
        AppUserDTO userDto = new AppUserDTO(
                1L, "Maria Silva Souza", "maria.souza", "maria.souza@sanem.org",
                Status.ACTIVE, new ProfileDTO(2L, "Atendente", "Attendant")
        );

        when(authService.getCurrentUser()).thenReturn(user);
        when(appUserRepository.findByLoginIgnoreCase("maria.souza")).thenReturn(java.util.Optional.empty());
        when(appUserRepository.findByEmailIgnoreCase("maria.souza@sanem.org")).thenReturn(java.util.Optional.empty());
        when(appUserRepository.save(user)).thenReturn(user);
        when(jwtService.generateToken("maria.souza")).thenReturn("renewed-token");
        when(appUserDTOMapper.convert(user)).thenReturn(userDto);

        AppUserProfileUpdateResponseDTO result = appUserService.updateCurrentUserProfile(update);

        assertEquals("Maria Silva Souza", user.getName());
        assertEquals("maria.souza", user.getLogin());
        assertEquals("maria.souza@sanem.org", user.getEmail());
        assertEquals(Status.ACTIVE, user.getStatus());
        assertSame(profile, user.getProfile());
        assertEquals("renewed-token", result.token());
        assertEquals(userDto, result.user());
        verify(appUserRepository).save(user);
    }

    @Test
    @DisplayName("changeCurrentUserPassword deve atualizar hash quando senha atual e confirmação forem válidas")
    void testChangeCurrentUserPasswordSuccess() {
        AppUser user = buildUser();
        ChangePasswordRequestDTO dto = new ChangePasswordRequestDTO(
                "OldPass@1",
                "NewPass@2",
                "NewPass@2"
        );

        when(authService.getCurrentUser()).thenReturn(user);
        when(passwordEncoder.matches("OldPass@1", "hashed-old")).thenReturn(true);
        when(passwordEncoder.matches("NewPass@2", "hashed-old")).thenReturn(false);
        when(passwordEncoder.encode("NewPass@2")).thenReturn("hashed-new");

        appUserService.changeCurrentUserPassword(dto);

        assertEquals("hashed-new", user.getPasswordHash());
        verify(appUserRepository, times(1)).save(user);
    }

    @Test
    @DisplayName("changeCurrentUserPassword deve falhar quando senha atual estiver incorreta")
    void testChangeCurrentUserPasswordWrongCurrentPassword() {
        AppUser user = buildUser();
        ChangePasswordRequestDTO dto = new ChangePasswordRequestDTO(
                "WrongPass@1",
                "NewPass@2",
                "NewPass@2"
        );

        when(authService.getCurrentUser()).thenReturn(user);
        when(passwordEncoder.matches("WrongPass@1", "hashed-old")).thenReturn(false);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> appUserService.changeCurrentUserPassword(dto)
        );

        assertEquals("Senha atual incorreta.", ex.getMessage());
        verify(appUserRepository, never()).save(any());
    }

    @Test
    @DisplayName("changeCurrentUserPassword deve falhar quando confirmação não conferir")
    void testChangeCurrentUserPasswordMismatchConfirmation() {
        AppUser user = buildUser();
        ChangePasswordRequestDTO dto = new ChangePasswordRequestDTO(
                "OldPass@1",
                "NewPass@2",
                "Different@3"
        );

        when(authService.getCurrentUser()).thenReturn(user);
        when(passwordEncoder.matches("OldPass@1", "hashed-old")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> appUserService.changeCurrentUserPassword(dto)
        );

        assertEquals("A confirmação da nova senha não confere.", ex.getMessage());
        verify(appUserRepository, never()).save(any());
    }

    @Test
    @DisplayName("changeCurrentUserPassword deve falhar quando nova senha for igual à atual")
    void testChangeCurrentUserPasswordSameAsOld() {
        AppUser user = buildUser();
        ChangePasswordRequestDTO dto = new ChangePasswordRequestDTO(
                "OldPass@1",
                "OldPass@1",
                "OldPass@1"
        );

        when(authService.getCurrentUser()).thenReturn(user);
        when(passwordEncoder.matches("OldPass@1", "hashed-old")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(
                IllegalArgumentException.class,
                () -> appUserService.changeCurrentUserPassword(dto)
        );

        assertEquals("A nova senha deve ser diferente da senha atual.", ex.getMessage());
        verify(appUserRepository, never()).save(any());
    }
}
