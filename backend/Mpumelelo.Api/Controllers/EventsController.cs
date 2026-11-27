using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Mpumelelo.Api.Data;
using Mpumelelo.Api.Models;

namespace Mpumelelo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class EventsController : ControllerBase
{
    private readonly AppDbContext _context;

    public EventsController(AppDbContext context)
    {
        _context = context;
    }

    // Get all published events
    [HttpGet]
    public async Task<IActionResult> GetEvents()
    {
        var events = await _context.Events
            .Where(e => e.IsPublished)
            .OrderBy(e => e.EventDate)
            .ToListAsync();

        return Ok(events);
    }

    // Get one event
    [HttpGet("{id}")]
    public async Task<IActionResult> GetEvent(int id)
    {
        var eventItem = await _context.Events.FindAsync(id);

        if (eventItem == null || !eventItem.IsPublished)
            return NotFound();

        return Ok(eventItem);
    }
}