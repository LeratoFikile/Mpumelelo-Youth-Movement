
using System.ComponentModel.DataAnnotations;

namespace Mpumelelo.Api.DTOs;

public class EventRequest
{
    [Required]
    [StringLength(150, MinimumLength = 3)]
    public string Title { get; set; } = string.Empty;

    [Required]
    [StringLength(3000, MinimumLength = 10)]
    public string Description { get; set; } = string.Empty;

    [Required]
    public DateTimeOffset EventDate { get; set; }

    [StringLength(200)]
    public string? Location { get; set; }
}
