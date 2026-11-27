
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mpumelelo.Api.Data;
using Mpumelelo.Api.DTOs;
using Mpumelelo.Api.Models;

namespace Mpumelelo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly IConfiguration _configuration;
    private readonly IPasswordHasher<AdminUser> _passwordHasher;

    public AuthController(
        AppDbContext context,
        IConfiguration configuration,
        IPasswordHasher<AdminUser> passwordHasher)
    {
        _context = context;
        _configuration = configuration;
        _passwordHasher = passwordHasher;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(AdminLoginRequest request)
    {
        var email = request.Email.Trim();

        var admin = await _context.AdminUsers
            .FirstOrDefaultAsync(a => a.Email == email);

        // Create the first administrator from User Secrets.
        if (admin == null &&
            !await _context.AdminUsers.AnyAsync())
        {
            var configuredEmail = _configuration["Admin:Email"];
            var configuredPassword = _configuration["Admin:Password"];

            if (string.IsNullOrWhiteSpace(configuredEmail) ||
                string.IsNullOrWhiteSpace(configuredPassword) ||
                !string.Equals(email, configuredEmail.Trim(),
                    StringComparison.OrdinalIgnoreCase) ||
                request.Password != configuredPassword)
            {
                return Unauthorized(new
                {
                    message = "Invalid email or password."
                });
            }

            admin = new AdminUser
            {
                Email = configuredEmail.Trim()
            };

            admin.PasswordHash = _passwordHasher.HashPassword(
                admin,
                configuredPassword
            );

            _context.AdminUsers.Add(admin);
            await _context.SaveChangesAsync();
        }

        if (admin == null)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        var verification = _passwordHasher.VerifyHashedPassword(
            admin,
            admin.PasswordHash,
            request.Password
        );

        if (verification == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "Invalid email or password."
            });
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, admin.Id.ToString()),
            new(ClaimTypes.Name, admin.Email),
            new(ClaimTypes.Role, "Admin")
        };

        var identity = new ClaimsIdentity(
            claims,
            CookieAuthenticationDefaults.AuthenticationScheme
        );

        var principal = new ClaimsPrincipal(identity);

        await HttpContext.SignInAsync(
            CookieAuthenticationDefaults.AuthenticationScheme,
            principal
        );

        return Ok(new
        {
            message = "Login successful.",
            email = admin.Email
        });
    }

    [Authorize]
    [HttpGet("session")]
    public IActionResult GetSession()
    {
        return Ok(new
        {
            authenticated = true,
            email = User.Identity?.Name
        });
    }

    [Authorize]
    [HttpPost("logout")]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync(
            CookieAuthenticationDefaults.AuthenticationScheme
        );

        return Ok(new
        {
            message = "Logged out successfully."
        });
    }
}
