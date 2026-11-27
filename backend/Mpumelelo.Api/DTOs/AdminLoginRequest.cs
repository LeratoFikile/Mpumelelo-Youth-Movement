using System.ComponentModel.DataAnnotations;

namespace Mpumelelo.Api.DTOs;

public class AdminLoginRequest
{
    [Required]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}